<?php

namespace App\Http\Controllers\Api;

use App\Enums\OrderStatus;
use App\Exceptions\ApiException;
use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Models\Review;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ReviewController extends Controller
{
    private function resource(Review $r, ?User $viewer, array $votedIds = []): array
    {
        return [
            'id' => $r->id, 'rating' => $r->rating, 'title' => $r->title, 'comment' => $r->comment, 'vehicle' => $r->vehicle,
            'author' => self::shortName($r->user?->name), 'verified_purchase' => true,
            'helpful_count' => (int) ($r->helpful_count ?? 0),
            'voted' => in_array($r->id, $votedIds, true),
            'mine' => $viewer?->id === $r->user_id,
            'created_at' => $r->created_at?->toIso8601String(),
        ];
    }

    /** "Jean Mballa" -> "Jean M." : never expose full customer names publicly. */
    private static function shortName(?string $name): string
    {
        $parts = preg_split('/\s+/', trim((string) $name)) ?: [];

        return count($parts) > 1 ? $parts[0].' '.mb_strtoupper(mb_substr($parts[1], 0, 1)).'.' : ($parts[0] ?: 'Client');
    }

    public static function hasPurchased(User $user, Product $product): bool
    {
        return DB::table('orders')->join('order_items', 'order_items.order_id', '=', 'orders.id')
            ->where('orders.user_id', $user->id)->where('orders.status', OrderStatus::Delivered->value)
            ->where('order_items.product_id', $product->id)->exists();
    }

    public function index(Request $request, string $slug)
    {
        $product = Product::query()->active()->where('slug', $slug)->firstOrFail();
        $viewer = $request->user('api');

        $base = $product->reviews()->where('is_published', true);
        $perStar = (clone $base)->select('rating', DB::raw('count(*) as c'))->groupBy('rating')->pluck('c', 'rating');
        $count = $perStar->sum();

        $stars = $request->query('stars');
        $listing = (clone $base)->when($stars === 'low', fn ($q) => $q->where('rating', '<=', 3))
            ->when(in_array($stars, ['4', '5'], true), fn ($q) => $q->where('rating', (int) $stars));

        $sort = $request->query('sort') === 'rating' ? ['rating', 'desc'] : ($request->query('sort') === 'helpful' ? ['helpful_count', 'desc'] : ['id', 'desc']);
        $page = $listing->with('user:id,name')->withCount(['voters as helpful_count'])
            ->orderBy(...$sort)->orderByDesc('id')->paginate(min((int) $request->query('per_page', 10), 50));

        $voted = $viewer ? DB::table('review_votes')->where('user_id', $viewer->id)->whereIn('review_id', $page->pluck('id'))->pluck('review_id')->all() : [];

        $mine = $viewer ? $product->reviews()->where('user_id', $viewer->id)->exists() : false;

        return response()->json([
            'data' => $page->getCollection()->map(fn ($r) => $this->resource($r, $viewer, $voted))->values(),
            'meta' => ['current_page' => $page->currentPage(), 'last_page' => $page->lastPage(), 'total' => $page->total()],
            'summary' => [
                'average' => $count ? round($perStar->map(fn ($c, $s) => $c * $s)->sum() / $count, 1) : null,
                'count' => $count,
                'breakdown' => collect([5, 4, 3, 2, 1])->mapWithKeys(fn ($s) => [$s => (int) ($perStar[$s] ?? 0)]),
            ],
            'viewer' => ['can_review' => $viewer ? (! $mine && self::hasPurchased($viewer, $product)) : false, 'has_reviewed' => $mine],
        ]);
    }

    /** Only customers whose order containing the product was delivered can review it, once. */
    public function store(Request $request, string $slug)
    {
        $data = $request->validate([
            'rating' => ['required', 'integer', 'between:1,5'],
            'title' => ['nullable', 'string', 'max:190'],
            'comment' => ['nullable', 'string', 'max:2000'],
            'vehicle' => ['nullable', 'string', 'max:150'],
        ]);
        $product = Product::query()->active()->where('slug', $slug)->firstOrFail();
        $user = $request->user();

        if (! self::hasPurchased($user, $product)) {
            throw new ApiException('Seuls les clients ayant reçu ce produit peuvent le noter.', 'review_not_allowed', 403);
        }
        if ($product->reviews()->where('user_id', $user->id)->exists()) {
            throw new ApiException('Vous avez déjà donné votre avis sur ce produit.', 'already_reviewed', 409);
        }

        $review = $product->reviews()->create($data + ['user_id' => $user->id]);

        return response()->json(['data' => $this->resource($review->load('user:id,name'), $user)], 201);
    }

    public function update(Request $request, int $id)
    {
        $review = Review::where('user_id', $request->user()->id)->findOrFail($id);
        $review->update($request->validate([
            'rating' => ['sometimes', 'integer', 'between:1,5'],
            'title' => ['nullable', 'string', 'max:190'],
            'comment' => ['nullable', 'string', 'max:2000'],
            'vehicle' => ['nullable', 'string', 'max:150'],
        ]));

        return response()->json(['data' => $this->resource($review->load('user:id,name'), $request->user())]);
    }

    public function destroy(Request $request, int $id)
    {
        Review::where('user_id', $request->user()->id)->findOrFail($id)->delete();

        return response()->noContent();
    }

    /** Toggle "helpful" (one vote per customer; cannot vote on your own review). */
    public function vote(Request $request, int $id)
    {
        $review = Review::where('is_published', true)->findOrFail($id);
        $user = $request->user();
        if ($review->user_id === $user->id) {
            throw new ApiException('Vous ne pouvez pas voter pour votre propre avis.', 'own_review', 403);
        }
        $changes = $review->voters()->toggle($user->id);

        return response()->json(['voted' => count($changes['attached']) > 0, 'helpful_count' => $review->voters()->count()]);
    }
}
