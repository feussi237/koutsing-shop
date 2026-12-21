<?php

use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Symfony\Component\HttpKernel\Exception\TooManyRequestsHttpException;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->api(append: [\App\Http\Middleware\NormalizePhones::class]);

        $middleware->alias([
            'admin' => App\Http\Middleware\EnsureAdmin::class,
            'active' => App\Http\Middleware\EnsureActive::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        // Every error under /api/* uses the same envelope: {"message", "code", "errors"?}.
        $exceptions->shouldRenderJsonWhen(fn (Request $request, Throwable $e) => $request->is('api/*') || $request->expectsJson());

        $envelope = fn (string $message, string $code, int $status, array $extra = [], array $headers = []) => response()->json(
            ['message' => $message, 'code' => $code] + $extra, $status, $headers,
        );

        $exceptions->render(fn (ValidationException $e, Request $r) => $r->is('api/*')
            ? $envelope($e->getMessage(), 'validation_error', 422, ['errors' => $e->errors()]) : null);
        $exceptions->render(fn (AuthenticationException $e, Request $r) => $r->is('api/*')
            ? $envelope('Authentification requise.', 'unauthenticated', 401) : null);
        $exceptions->render(fn (AuthorizationException $e, Request $r) => $r->is('api/*')
            ? $envelope('Action non autorisée.', 'forbidden', 403) : null);
        $exceptions->render(fn (ModelNotFoundException|NotFoundHttpException $e, Request $r) => $r->is('api/*')
            ? $envelope('Ressource introuvable.', 'not_found', 404) : null);
        $exceptions->render(fn (TooManyRequestsHttpException $e, Request $r) => $r->is('api/*')
            ? $envelope('Trop de requêtes, réessayez dans un instant.', 'too_many_requests', 429, [], $e->getHeaders()) : null);
        $exceptions->render(fn (HttpExceptionInterface $e, Request $r) => $r->is('api/*')
            ? $envelope($e->getMessage() ?: 'Erreur.', $e->getStatusCode() === 403 ? 'forbidden' : 'http_error', $e->getStatusCode(), [], $e->getHeaders()) : null);
        $exceptions->render(fn (Throwable $e, Request $r) => $r->is('api/*') && ! config('app.debug') && ! $e instanceof App\Exceptions\ApiException
            ? $envelope('Une erreur interne est survenue.', 'server_error', 500) : null);
    })->create();
