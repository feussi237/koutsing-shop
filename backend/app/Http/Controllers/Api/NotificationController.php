<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\UserNotification;
use Illuminate\Http\Request;

class NotificationController extends Controller
{
    private function mine(Request $request)
    {
        return UserNotification::where('user_id', $request->user()->id);
    }

    public function index(Request $request)
    {
        $page = $this->mine($request)->latest('id')->paginate(min((int) $request->query('per_page', 20), 50));

        return response()->json([
            'data' => $page->getCollection()->map(fn ($n) => [
                'id' => $n->id, 'type' => $n->type->value, 'title' => $n->title, 'message' => $n->message,
                'read' => $n->status === 'read', 'data' => $n->data, 'created_at' => $n->created_at?->toIso8601String(),
            ])->values(),
            'meta' => ['current_page' => $page->currentPage(), 'last_page' => $page->lastPage(), 'total' => $page->total()],
            'unread_count' => $this->mine($request)->where('status', 'unread')->count(),
        ]);
    }

    public function read(Request $request, int $id)
    {
        $this->mine($request)->findOrFail($id)->update(['status' => 'read']);

        return response()->json(['unread_count' => $this->mine($request)->where('status', 'unread')->count()]);
    }

    public function readAll(Request $request)
    {
        $this->mine($request)->where('status', 'unread')->update(['status' => 'read']);

        return response()->json(['unread_count' => 0]);
    }
}
