<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\AddressResource;
use App\Models\ShippingAddress;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AddressController extends Controller
{
    private function rules(): array
    {
        return [
            'label' => ['sometimes', 'string', 'max:60'],
            'recipient_name' => ['required', 'string', 'max:150'],
            'phone' => ['required', 'string', 'regex:'.\App\Support\Phone::REGEX],
            'address_line' => ['required', 'string', 'max:255'],
            'city' => ['required', 'string', 'max:120'],
            'region' => ['nullable', 'string', 'max:120'],
            'postal_code' => ['nullable', 'string', 'max:20'],
            'country' => ['sometimes', 'string', 'max:80'],
            'is_default' => ['sometimes', 'boolean'],
        ];
    }

    /** Every query is scoped to the signed-in user: another customer's address answers 404. */
    private function own(Request $request, int $id): ShippingAddress
    {
        return $request->user()->addresses()->findOrFail($id);
    }

    public function index(Request $request)
    {
        return AddressResource::collection($request->user()->addresses()->orderByDesc('is_default')->orderBy('id')->get());
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate($this->rules());

        $address = DB::transaction(function () use ($request, $data) {
            $user = $request->user();
            $first = ! $user->addresses()->exists();
            $makeDefault = $first || ($data['is_default'] ?? false);
            if ($makeDefault) {
                $user->addresses()->update(['is_default' => false]);
            }

            return $user->addresses()->create($data + ['is_default' => $makeDefault]);
        });

        return (new AddressResource($address))->response()->setStatusCode(201);
    }

    public function update(Request $request, int $id): AddressResource
    {
        $address = $this->own($request, $id);
        $data = $request->validate($this->rules());

        DB::transaction(function () use ($request, $address, $data) {
            if ($data['is_default'] ?? false) {
                $request->user()->addresses()->where('id', '!=', $address->id)->update(['is_default' => false]);
            }
            // The default address cannot be un-defaulted directly: pick another one instead.
            if (($data['is_default'] ?? true) === false && $address->is_default) {
                unset($data['is_default']);
            }
            $address->update($data);
        });

        return new AddressResource($address->refresh());
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        $address = $this->own($request, $id);

        DB::transaction(function () use ($request, $address) {
            $wasDefault = $address->is_default;
            $address->delete();
            if ($wasDefault) {
                $request->user()->addresses()->orderBy('id')->first()?->update(['is_default' => true]);
            }
        });

        return response()->json(null, 204);
    }
}
