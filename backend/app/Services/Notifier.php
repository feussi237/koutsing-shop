<?php

namespace App\Services;

use App\Enums\NotificationType;
use App\Enums\UserRole;
use App\Models\User;
use App\Models\UserNotification;

/** Creates in-app notifications (the customer's bell and the admin's inbox). */
class Notifier
{
    public static function to(User|int $user, NotificationType $type, string $title, string $message, array $data = []): UserNotification
    {
        return UserNotification::create([
            'user_id' => $user instanceof User ? $user->id : $user,
            'type' => $type->value, 'title' => $title, 'message' => $message, 'data' => $data ?: null,
        ]);
    }

    public static function toAdmins(NotificationType $type, string $title, string $message, array $data = []): void
    {
        User::query()->where('role', UserRole::Admin->value)->where('is_active', true)->pluck('id')
            ->each(fn ($id) => self::to($id, $type, $title, $message, $data));
    }
}
