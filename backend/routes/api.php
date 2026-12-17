<?php

use App\Http\Controllers\Api\Admin\CustomerAdminController;
use App\Http\Controllers\Api\Admin\DashboardController;
use App\Http\Controllers\Api\Admin\OrderAdminController;
use App\Http\Controllers\Api\Admin\ProductAdminController;
use App\Http\Controllers\Api\Admin\ReferenceDataController;
use App\Http\Controllers\Api\Admin\RequestAdminController;
use App\Http\Controllers\Api\Admin\SettingsAdminController;
use App\Http\Controllers\Api\AddressController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CartController;
use App\Http\Controllers\Api\CatalogueController;
use App\Http\Controllers\Api\ReviewController;
use App\Http\Controllers\Api\SettingsController;
use App\Http\Controllers\Api\SparePartRequestController;
use App\Http\Controllers\Api\NotificationController;
use App\Http\Controllers\Api\OrderController;
use App\Http\Controllers\Api\ProfileController;
use Illuminate\Support\Facades\Route;

Route::middleware('throttle:api')->group(function () {
    // ---- Public -------------------------------------------------------------
    Route::post('auth/register', [AuthController::class, 'register'])->middleware('throttle:register');
    Route::post('auth/login', [AuthController::class, 'login'])->middleware('throttle:login');
    Route::post('auth/forgot-password', [AuthController::class, 'forgotPassword'])->middleware('throttle:password-reset');
    Route::post('auth/reset-password', [AuthController::class, 'resetPassword'])->middleware('throttle:password-reset');

    Route::get('settings', [SettingsController::class, 'show']);
    Route::get('products', [CatalogueController::class, 'index']);
    Route::get('products/{slug}', [CatalogueController::class, 'show']);
    Route::get('products/{slug}/compatibility', [CatalogueController::class, 'compatibility']);
    Route::get('products/{slug}/reviews', [ReviewController::class, 'index']);
    Route::get('categories', [CatalogueController::class, 'categories']);
    Route::get('brands', [CatalogueController::class, 'brands']);
    Route::get('vehicles', [CatalogueController::class, 'vehicles']);
    Route::post('part-requests', [SparePartRequestController::class, 'store'])->middleware('throttle:public-form');

    // ---- Signed-in users ----------------------------------------------------
    Route::middleware(['auth:api', 'active'])->group(function () {
        Route::post('auth/logout', [AuthController::class, 'logout']);
        Route::get('me', [ProfileController::class, 'show']);
        Route::patch('me', [ProfileController::class, 'update']);
        Route::put('me/password', [ProfileController::class, 'updatePassword']);
        Route::get('cart', [CartController::class, 'show']);
        Route::post('cart/items', [CartController::class, 'addItem']);
        Route::patch('cart/items/{slug}', [CartController::class, 'updateItem']);
        Route::delete('cart/items/{slug}', [CartController::class, 'removeItem']);
        Route::delete('cart', [CartController::class, 'clear']);
        Route::post('cart/merge', [CartController::class, 'merge']);
        Route::get('me/part-requests', [SparePartRequestController::class, 'mine']);
        Route::post('products/{slug}/reviews', [ReviewController::class, 'store'])->middleware('throttle:public-form');
        Route::patch('reviews/{id}', [ReviewController::class, 'update']);
        Route::delete('reviews/{id}', [ReviewController::class, 'destroy']);
        Route::post('reviews/{id}/helpful', [ReviewController::class, 'vote']);
        Route::get('orders', [OrderController::class, 'index']);
        Route::post('orders', [OrderController::class, 'store'])->middleware('throttle:checkout');
        Route::get('orders/{number}', [OrderController::class, 'show']);
        Route::post('orders/{number}/cancel', [OrderController::class, 'cancel']);
        Route::post('orders/{number}/payment', [OrderController::class, 'pay'])->middleware('throttle:checkout');
        Route::get('notifications', [NotificationController::class, 'index']);
        Route::post('notifications/read-all', [NotificationController::class, 'readAll']);
        Route::post('notifications/{id}/read', [NotificationController::class, 'read']);
        Route::apiResource('me/addresses', AddressController::class)->except('show')->parameters(['addresses' => 'id']);

        // ---- Administrator ---------------------------------------------------------
        Route::prefix('admin')->middleware('admin')->group(function () {
            Route::get('dashboard', [DashboardController::class, 'stats']);
            Route::get('reports/{type}', [DashboardController::class, 'report']);

            Route::get('products', [ProductAdminController::class, 'index']);
            Route::post('products', [ProductAdminController::class, 'store']);
            Route::get('products/{id}', [ProductAdminController::class, 'show'])->whereNumber('id');
            Route::put('products/{id}', [ProductAdminController::class, 'update'])->whereNumber('id');
            Route::delete('products/{id}', [ProductAdminController::class, 'destroy'])->whereNumber('id');
            Route::post('products/{id}/restore', [ProductAdminController::class, 'restore'])->whereNumber('id');
            Route::get('products/{id}/images', [ProductAdminController::class, 'images'])->whereNumber('id');
            Route::post('products/{id}/images', [ProductAdminController::class, 'addImage'])->whereNumber('id');
            Route::delete('product-images/{imageId}', [ProductAdminController::class, 'deleteImage'])->whereNumber('imageId');
            Route::put('products/{id}/compatibility', [ProductAdminController::class, 'syncCompatibility'])->whereNumber('id');
            Route::post('products/{id}/stock', [ProductAdminController::class, 'adjustStock'])->whereNumber('id');
            Route::get('products/{id}/stock-movements', [ProductAdminController::class, 'movements'])->whereNumber('id');
            Route::get('inventory', [ProductAdminController::class, 'inventory']);

            Route::prefix('ref/{kind}')->whereIn('kind', ['categories', 'brands', 'suppliers', 'vehicle-makes', 'vehicle-models'])->group(function () {
                Route::get('/', [ReferenceDataController::class, 'index']);
                Route::post('/', [ReferenceDataController::class, 'store']);
                Route::put('{id}', [ReferenceDataController::class, 'update'])->whereNumber('id');
                Route::delete('{id}', [ReferenceDataController::class, 'destroy'])->whereNumber('id');
            });

            Route::get('customers', [CustomerAdminController::class, 'index']);
            Route::get('customers/{id}', [CustomerAdminController::class, 'show'])->whereNumber('id');
            Route::patch('customers/{id}', [CustomerAdminController::class, 'update'])->whereNumber('id');

            Route::get('orders', [OrderAdminController::class, 'index']);
            Route::get('orders/{number}', [OrderAdminController::class, 'show']);
            Route::post('orders/{number}/validate', [OrderAdminController::class, 'validateOrder']);
            Route::post('orders/{number}/status', [OrderAdminController::class, 'updateStatus']);
            Route::post('orders/{number}/payment/confirm', [OrderAdminController::class, 'confirmPayment']);
            Route::patch('orders/{number}/delivery', [OrderAdminController::class, 'updateDelivery']);
            Route::get('deliveries', [OrderAdminController::class, 'deliveries']);

            Route::get('part-requests', [RequestAdminController::class, 'index']);
            Route::patch('part-requests/{id}', [RequestAdminController::class, 'respond'])->whereNumber('id');

            Route::get('settings', [SettingsAdminController::class, 'show']);
            Route::put('settings', [SettingsAdminController::class, 'update']);
            Route::get('languages', [SettingsAdminController::class, 'languages']);
            Route::put('languages/{code}', [SettingsAdminController::class, 'saveLanguage']);
            Route::post('notifications', [SettingsAdminController::class, 'sendNotification']);
        });
    });
});
