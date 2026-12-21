<?php

namespace App\Http\Controllers\Api;

use App\Enums\NotificationType;
use App\Enums\RequestStatus;
use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Models\SparePartsRequest;
use App\Models\User;
use App\Services\Notifier;
use Illuminate\Http\Request;

class SparePartRequestController extends Controller
{
    public static function resource(SparePartsRequest $r): array
    {
        return [
            'id' => $r->id, 'reference_number' => $r->reference_number, 'vehicle' => $r->vehicle,
            'description' => $r->description, 'status' => $r->status->value,
            'admin_response' => $r->admin_response, 'responded_at' => $r->responded_at?->toIso8601String(),
            'contact_name' => $r->contact_name, 'contact_email' => $r->contact_email, 'contact_phone' => $r->contact_phone,
            'created_at' => $r->created_at?->toIso8601String(),
        ];
    }

    /** Open to visitors and customers. A signed-in customer's request is linked to the account. */
    public function store(Request $request)
    {
        $user = $request->user('api');
        $data = $request->validate([
            'contact_name' => [$user ? 'nullable' : 'required', 'string', 'max:150'],
            'contact_email' => ['nullable', 'email', 'max:190'],
            'contact_phone' => ['nullable', 'string', 'regex:'.\App\Support\Phone::REGEX],
            'reference_number' => ['nullable', 'string', 'max:120'],
            'vehicle' => ['nullable', 'string', 'max:190'],
            'description' => ['required', 'string', 'min:10', 'max:2000'],
        ]);
        if (! $user && empty($data['contact_email']) && empty($data['contact_phone'])) {
            return response()->json([
                'message' => 'Indiquez un e-mail ou un téléphone pour que nous puissions vous répondre.', 'code' => 'validation_error',
                'errors' => ['contact_email' => ['Indiquez un e-mail ou un téléphone.']],
            ], 422);
        }
        if ($user) {
            $data['contact_name'] = $data['contact_name'] ?? $user->name;
            $data['contact_email'] = $data['contact_email'] ?? $user->email;
            $data['contact_phone'] = $data['contact_phone'] ?? $user->phone;
        }

        $record = SparePartsRequest::create($data + ['user_id' => $user?->id, 'status' => RequestStatus::Pending]);

        Notifier::toAdmins(NotificationType::Request, 'Nouvelle demande de pièce',
            "{$record->contact_name} cherche : ".mb_strimwidth($record->description, 0, 120, '…'), ['request_id' => $record->id]);

        return response()->json(['data' => self::resource($record)], 201);
    }

    public function mine(Request $request)
    {
        return response()->json(['data' => $request->user()->partRequests()->latest('id')->get()->map(fn ($r) => self::resource($r))]);
    }
}
