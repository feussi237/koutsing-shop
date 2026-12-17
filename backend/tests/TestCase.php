<?php

namespace Tests;

use App\Enums\UserRole;
use App\Models\ApiToken;
use App\Models\User;
use Illuminate\Foundation\Testing\TestCase as BaseTestCase;

abstract class TestCase extends BaseTestCase
{
    protected function makeUser(array $attributes = [], bool $admin = false): User
    {
        $user = User::factory()->create($attributes);
        if ($admin) {
            $user->role = UserRole::Admin;
            $user->save();
        }

        return $user;
    }

    /** Sends the next requests as this user (bearer token, like the React app). */
    protected function actingAsToken(User $user): static
    {
        $this->app['auth']->forgetGuards(); // the guard caches the user between requests of one test

        return $this->withHeader('Authorization', 'Bearer '.ApiToken::issue($user, 'test'));
    }
}
