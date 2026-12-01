<?php

use App\Http\Controllers\Api\AdviceController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\ConstatController;
use App\Http\Controllers\Api\ExpenseController;
use App\Http\Controllers\Api\FavoriteController;
use App\Http\Controllers\Api\GarageController;
use App\Http\Controllers\Api\InquiryController;
use App\Http\Controllers\Api\InspectionController;
use App\Http\Controllers\Api\MetaController;
use App\Http\Controllers\Api\NotificationController;
use App\Http\Controllers\Api\ParkVehicleController;
use App\Http\Controllers\Api\QuoteController;
use App\Http\Controllers\Api\QuoteHeaderController;
use App\Http\Controllers\Api\SavedSearchController;
use App\Http\Controllers\Api\VehicleController;
use App\Http\Controllers\Api\WorkOrderController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function () {
    Route::get('/health', fn () => response()->json(['status' => 'ok', 'app' => 'MboaAuto.cm']));

    Route::get('/meta/filters', [MetaController::class, 'filters']);

    Route::get('/vehicles', [VehicleController::class, 'index']);
    Route::get('/vehicles/{vehicle}', [VehicleController::class, 'show']);
    Route::post('/vehicles/{vehicle}/inquiries', [InquiryController::class, 'store']);
    Route::get('/garages', [GarageController::class, 'index']);

    Route::post('/auth/register', [AuthController::class, 'register']);
    Route::post('/auth/login', [AuthController::class, 'login']);

    Route::middleware('auth:sanctum')->group(function () {
        Route::post('/auth/logout', [AuthController::class, 'logout']);
        Route::get('/auth/me', [AuthController::class, 'me']);
        Route::put('/auth/profile', [AuthController::class, 'updateProfile']);

        Route::get('/my-vehicles', [VehicleController::class, 'myVehicles']);
        Route::get('/my-inquiries', [InquiryController::class, 'index']);
        Route::post('/vehicles', [VehicleController::class, 'store']);
        Route::put('/vehicles/{vehicle}', [VehicleController::class, 'update']);
        Route::delete('/vehicles/{vehicle}', [VehicleController::class, 'destroy']);

        Route::get('/favorites', [FavoriteController::class, 'index']);
        Route::post('/favorites/{vehicle}/toggle', [FavoriteController::class, 'toggle']);

        Route::get('/saved-searches', [SavedSearchController::class, 'index']);
        Route::post('/saved-searches', [SavedSearchController::class, 'store']);
        Route::delete('/saved-searches/{savedSearch}', [SavedSearchController::class, 'destroy']);

        // Mon Parc & Constats
        Route::get('/park/lookup', [ParkVehicleController::class, 'lookup']);
        Route::get('/park/vehicles', [ParkVehicleController::class, 'index']);
        Route::post('/park/vehicles', [ParkVehicleController::class, 'store']);
        Route::get('/park/vehicles/{parkVehicle}', [ParkVehicleController::class, 'show']);
        Route::put('/park/vehicles/{parkVehicle}', [ParkVehicleController::class, 'update']);
        Route::patch('/park/vehicles/{parkVehicle}/mileage', [ParkVehicleController::class, 'updateMileage']);
        Route::delete('/park/vehicles/{parkVehicle}', [ParkVehicleController::class, 'destroy']);
        Route::get('/park/vehicles/{parkVehicle}/constats', [ConstatController::class, 'indexForVehicle']);
        Route::post('/constats', [ConstatController::class, 'store']);
        Route::delete('/constats/{constat}', [ConstatController::class, 'destroy']);

        // En-tête & Mes Devis
        Route::get('/quote-header', [QuoteHeaderController::class, 'show']);
        Route::post('/quote-header', [QuoteHeaderController::class, 'upsert']);
        Route::get('/quotes', [QuoteController::class, 'index']);
        Route::post('/quotes', [QuoteController::class, 'store']);
        Route::get('/quotes/{quote}', [QuoteController::class, 'show']);
        Route::put('/quotes/{quote}', [QuoteController::class, 'update']);
        Route::post('/quotes/{quote}/validate', [QuoteController::class, 'validateQuote']);
        Route::post('/quotes/{quote}/payment', [QuoteController::class, 'addPayment']);
        Route::delete('/quotes/{quote}', [QuoteController::class, 'destroy']);

        // Travaux, Dépenses, Alertes & Notifications, Conseils
        Route::get('/works', [WorkOrderController::class, 'index']);
        Route::post('/works', [WorkOrderController::class, 'store']);
        Route::put('/works/{workOrder}', [WorkOrderController::class, 'update']);
        Route::delete('/works/{workOrder}', [WorkOrderController::class, 'destroy']);

        Route::get('/expenses', [ExpenseController::class, 'index']);
        Route::post('/expenses', [ExpenseController::class, 'store']);
        Route::delete('/expenses/{expense}', [ExpenseController::class, 'destroy']);

        Route::get('/notifications', [NotificationController::class, 'index']);
        Route::post('/notifications/{notification}/read', [NotificationController::class, 'markRead']);
        Route::post('/notifications/read-all', [NotificationController::class, 'markAllRead']);

        Route::get('/advice', [AdviceController::class, 'index']);

        // Rendez-vous garages
        Route::get('/appointments', [GarageController::class, 'appointments']);
        Route::post('/appointments', [GarageController::class, 'storeAppointment']);
        Route::patch('/appointments/{appointment}', [GarageController::class, 'updateAppointment']);

        // Inspections pré-achat
        Route::get('/inspections', [InspectionController::class, 'index']);
        Route::post('/vehicles/{vehicle}/inspections', [InspectionController::class, 'store']);
        Route::post('/inspections/{inspection}/complete', [InspectionController::class, 'complete']);
    });
});
