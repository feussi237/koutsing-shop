<?php

namespace App\Http\Controllers\Api\Admin;

use App\Enums\NotificationType;
use App\Enums\RequestStatus;
use App\Http\Controllers\Api\SparePartRequestController;
use App\Http\Controllers\Controller;
use App\Models\SparePartsRequest;
use App\Services\Notifier;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class RequestAdminController extends Controller
{
    public function index(Request $request)
    {
        $request->validate(['status' => ['nullable', Rule::enum(RequestStatus::class)]]);
        $q = SparePartsRequest::query()->latest('id');
        if ($request->filled('status')) {
            $q->where('status', $request->query('status'));
        }

        return response()->json($q->paginate($request->integer('per_page', 20))->through(fn ($r) => SparePartRequestController::resource($r) + ['has_account' => $r->user_id !== null]));
    }

    /** Answer a request: set its status and write the reply. Registered customers get a notification. */
    public function respond(Request $request, int $id)
    {
        $data = $request->validate(['status' => ['required', Rule::enum(RequestStatus::class)], 'admin_response' => ['nullable', 'string', 'max:2000']]);
        $r = SparePartsRequest::findOrFail($id);
        $r->update($data + ['responded_by' => $request->user()->id, 'responded_at' => now()]);

        if ($r->user_id && $r->status !== RequestStatus::Pending) {
            Notifier::to($r->user_id, NotificationType::Request, 'Réponse à votre demande de pièce', $r->admin_response ?: 'Le statut de votre demande a changé.', ['request_id' => $r->id]);
        }

        return response()->json(['data' => SparePartRequestController::resource($r)]);
    }
}
