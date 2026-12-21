<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Illuminate\Auth\Notifications\ResetPassword;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use RefreshDatabase;

    private array $valid = [
        'name' => 'Thomas Martin', 'email' => 'thomas@example.test', 'phone' => '699123456',
        'password' => 'Password#2026', 'password_confirmation' => 'Password#2026',
    ];

    public function test_register_creates_a_customer_and_returns_a_token(): void
    {
        $response = $this->postJson('/api/auth/register', $this->valid + ['role' => 'admin'])->assertCreated();

        $response->assertJsonPath('user.role', 'customer')->assertJsonStructure(['token']);
        $this->assertSame('customer', User::first()->role->value, 'role must not be settable by the client');
        $this->assertDatabaseMissing('users', ['password' => 'Password#2026']);
    }

    public function test_register_validates_input_with_the_error_envelope(): void
    {
        $this->postJson('/api/auth/register', ['email' => 'nope', 'password' => 'short'])
            ->assertStatus(422)
            ->assertJsonPath('code', 'validation_error')
            ->assertJsonStructure(['message', 'errors' => ['name', 'email', 'phone', 'password']]);

        $this->makeUser(['email' => 'thomas@example.test']);
        $this->postJson('/api/auth/register', $this->valid)->assertStatus(422)->assertJsonValidationErrors('email');
    }

    public function test_phone_numbers_are_normalized_and_limited_to_supported_countries(): void
    {
        // Local Cameroon number (default) and Nigerian number with spaces both end up as +<code><number>.
        $this->postJson('/api/auth/register', ['phone' => '699 12 34 56'] + $this->valid)->assertCreated();
        $this->assertSame('+237699123456', User::first()->phone);

        $this->postJson('/api/auth/register', ['phone' => '+234 803 123 4567', 'email' => 'ng@example.test'] + $this->valid)->assertCreated();
        $this->assertSame('+2348031234567', User::where('email', 'ng@example.test')->first()->phone);

        foreach (['+33612345678', '+243812345678', '+237abc'] as $bad) {
            $this->postJson('/api/auth/register', ['phone' => $bad, 'email' => 'x'.md5($bad).'@example.test'] + $this->valid)
                ->assertStatus(422)->assertJsonValidationErrors('phone');
        }
    }

    public function test_login_logout_and_me(): void
    {
        $user = $this->makeUser(['email' => 'a@example.test']);

        $token = $this->postJson('/api/auth/login', ['email' => 'a@example.test', 'password' => 'Password#2026'])
            ->assertOk()->json('token');

        $this->withHeader('Authorization', "Bearer $token")->getJson('/api/me')->assertOk()->assertJsonPath('data.email', 'a@example.test');
        $this->app['auth']->forgetGuards();
        $this->withHeader('Authorization', "Bearer $token")->postJson('/api/auth/logout')->assertOk();

        $this->app['auth']->forgetGuards();
        $this->withHeader('Authorization', "Bearer $token")->getJson('/api/me')->assertUnauthorized()->assertJsonPath('code', 'unauthenticated');
        $this->assertSame($user->id, User::where('email', 'a@example.test')->value('id'));
    }

    public function test_login_failures_do_not_reveal_which_part_was_wrong(): void
    {
        $this->makeUser(['email' => 'a@example.test']);

        $wrongPassword = $this->postJson('/api/auth/login', ['email' => 'a@example.test', 'password' => 'bad'])->assertUnauthorized();
        $unknownEmail = $this->postJson('/api/auth/login', ['email' => 'ghost@example.test', 'password' => 'bad'])->assertUnauthorized();
        $this->assertSame($wrongPassword->json(), $unknownEmail->json());
    }

    public function test_login_is_rate_limited(): void
    {
        for ($i = 0; $i < 5; $i++) {
            $this->postJson('/api/auth/login', ['email' => 'a@example.test', 'password' => 'bad'])->assertUnauthorized();
        }
        $this->postJson('/api/auth/login', ['email' => 'a@example.test', 'password' => 'bad'])
            ->assertStatus(429)->assertJsonPath('code', 'too_many_requests')->assertHeader('Retry-After');
    }

    public function test_disabled_account_cannot_log_in_or_use_an_existing_token(): void
    {
        $user = $this->makeUser(['email' => 'a@example.test']);
        $user->forceFill(['is_active' => false])->save();

        $this->postJson('/api/auth/login', ['email' => 'a@example.test', 'password' => 'Password#2026'])
            ->assertForbidden()->assertJsonPath('code', 'account_disabled');
        $this->actingAsToken($user)->getJson('/api/me')->assertForbidden();
    }

    public function test_password_reset_flow(): void
    {
        Notification::fake();
        $user = $this->makeUser(['email' => 'a@example.test']);
        $oldToken = $this->postJson('/api/auth/login', ['email' => 'a@example.test', 'password' => 'Password#2026'])->json('token');

        // Same answer for known and unknown e-mails.
        $known = $this->postJson('/api/auth/forgot-password', ['email' => 'a@example.test'])->assertOk()->json();
        $this->postJson('/api/auth/forgot-password', ['email' => 'ghost@example.test'])->assertOk()->assertJson($known);

        $resetToken = null;
        Notification::assertSentTo($user, ResetPassword::class, function ($n) use (&$resetToken) {
            $resetToken = $n->token;

            return true;
        });

        $this->postJson('/api/auth/reset-password', ['token' => 'wrong', 'email' => 'a@example.test', 'password' => 'NewPassword#1', 'password_confirmation' => 'NewPassword#1'])
            ->assertStatus(422)->assertJsonPath('code', 'invalid_reset_token');

        $this->postJson('/api/auth/reset-password', ['token' => $resetToken, 'email' => 'a@example.test', 'password' => 'NewPassword#1', 'password_confirmation' => 'NewPassword#1'])
            ->assertOk();

        $this->postJson('/api/auth/login', ['email' => 'a@example.test', 'password' => 'NewPassword#1'])->assertOk();
        $this->app['auth']->forgetGuards();
        $this->withHeader('Authorization', "Bearer $oldToken")->getJson('/api/me')->assertUnauthorized();
    }

    public function test_profile_and_password_update(): void
    {
        $user = $this->makeUser(['email' => 'a@example.test']);

        $this->actingAsToken($user)->patchJson('/api/me', ['name' => 'Nouveau Nom', 'phone' => '677000111'])
            ->assertOk()->assertJsonPath('data.name', 'Nouveau Nom');

        // New e-mail needs the current password.
        $this->actingAsToken($user)->patchJson('/api/me', ['email' => 'b@example.test'])->assertStatus(422);
        $this->actingAsToken($user)->patchJson('/api/me', ['email' => 'b@example.test', 'current_password' => 'wrong'])->assertStatus(422);
        $this->actingAsToken($user)->patchJson('/api/me', ['email' => 'b@example.test', 'current_password' => 'Password#2026'])->assertOk();

        $this->actingAsToken($user)->putJson('/api/me/password', ['current_password' => 'wrong', 'password' => 'NewPassword#1', 'password_confirmation' => 'NewPassword#1'])
            ->assertStatus(422)->assertJsonValidationErrors('current_password');
        $this->actingAsToken($user)->putJson('/api/me/password', ['current_password' => 'Password#2026', 'password' => 'NewPassword#1', 'password_confirmation' => 'NewPassword#1'])
            ->assertOk();
    }

    public function test_addresses_are_private_and_keep_exactly_one_default(): void
    {
        $alice = $this->makeUser();
        $bob = $this->makeUser();
        $payload = ['recipient_name' => 'Alice', 'phone' => '699000000', 'address_line' => 'Rue 1', 'city' => 'Douala'];

        $first = $this->actingAsToken($alice)->postJson('/api/me/addresses', $payload)->assertCreated()->assertJsonPath('data.is_default', true)->json('data.id');
        $second = $this->actingAsToken($alice)->postJson('/api/me/addresses', $payload + ['is_default' => true])->assertCreated()->json('data.id');
        $this->assertSame(1, $alice->addresses()->where('is_default', true)->count());
        $this->assertTrue($alice->addresses()->find($second)->is_default);

        // IDOR: Bob cannot read, change or delete Alice's address; the API answers 404.
        $this->actingAsToken($bob)->putJson("/api/me/addresses/$first", $payload)->assertNotFound();
        $this->actingAsToken($bob)->deleteJson("/api/me/addresses/$first")->assertNotFound();
        $this->assertDatabaseHas('shipping_addresses', ['id' => $first]);

        // Deleting the default promotes another one.
        $this->actingAsToken($alice)->deleteJson("/api/me/addresses/$second")->assertNoContent();
        $this->assertTrue($alice->addresses()->find($first)->is_default);
    }

    public function test_protected_routes_require_a_token(): void
    {
        $this->getJson('/api/me')->assertUnauthorized();
        $this->getJson('/api/me/addresses')->assertUnauthorized();
    }
}
