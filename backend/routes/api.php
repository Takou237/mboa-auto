<?php

use App\Http\Controllers\Api\AdminController;
use App\Http\Controllers\Api\AdviceController;
use App\Http\Controllers\Api\AssistantController;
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
use App\Http\Controllers\Api\SiteConfigController;
use App\Http\Controllers\Api\SellerController;
use App\Http\Controllers\Api\SparePartController;
use App\Http\Controllers\Api\VehicleController;
use App\Http\Controllers\Api\WorkOrderController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function () {
    Route::get('/health', fn () => response()->json(['status' => 'ok', 'app' => 'MboaAuto.cm']));

    Route::get('/site-config', [SiteConfigController::class, 'show']);
    Route::get('/meta/filters', [MetaController::class, 'filters']);

    Route::get('/vehicles', [VehicleController::class, 'index']);
    Route::get('/vehicles/{vehicle}', [VehicleController::class, 'show']);
    Route::post('/vehicles/{vehicle}/inquiries', [InquiryController::class, 'store']);
    Route::get('/garages', [GarageController::class, 'index']);
    Route::get('/garages/{id}', [GarageController::class, 'show'])->whereNumber('id');
    Route::get('/sellers/{user}', [SellerController::class, 'show']);
    Route::get('/park/public/{vehicleCode}', [ParkVehicleController::class, 'publicHistory']);
    Route::get('/park/vehicles/{parkVehicle}/qr-print', [ParkVehicleController::class, 'qrPrint'])->name('park.qr-print');
    Route::get('/quotes/{quote}/pdf', [QuoteController::class, 'pdf'])->name('quotes.pdf');

    // Pièces détachées (public)
    Route::get('/spare-parts', [SparePartController::class, 'index']);
    Route::get('/spare-parts/meta', [SparePartController::class, 'meta']);
    Route::get('/spare-parts/{sparePart}', [SparePartController::class, 'show']);
    Route::post('/assistant/chat', [AssistantController::class, 'chat']);

    Route::post('/auth/register', [AuthController::class, 'register']);
    Route::post('/auth/login', [AuthController::class, 'login']);
    Route::post('/admin/login', [AdminController::class, 'login']);

    Route::middleware('auth:sanctum')->group(function () {
        Route::post('/auth/logout', [AuthController::class, 'logout']);
        Route::get('/auth/me', [AuthController::class, 'me']);
        Route::put('/auth/profile', [AuthController::class, 'updateProfile']);
        Route::put('/auth/email', [AuthController::class, 'updateEmail']);
        Route::put('/auth/password', [AuthController::class, 'updatePassword']);
        Route::post('/auth/verify-phone', [AuthController::class, 'verifyPhone']);
        Route::put('/auth/communication', [AuthController::class, 'updateCommunication']);
        Route::delete('/auth/account', [AuthController::class, 'deleteAccount']);

        Route::get('/my-vehicles', [VehicleController::class, 'myVehicles']);
        Route::get('/my-inquiries', [InquiryController::class, 'index']);
        Route::post('/my-inquiries/{inquiry}/read', [InquiryController::class, 'markRead']);
        Route::post('/vehicles', [VehicleController::class, 'store']);
        Route::post('/vehicles/{vehicle}', [VehicleController::class, 'update']);
        Route::put('/vehicles/{vehicle}', [VehicleController::class, 'update']);
        Route::delete('/vehicles/{vehicle}', [VehicleController::class, 'destroy']);

        // Pièces détachées (création / suppression)
        Route::post('/spare-parts', [SparePartController::class, 'store']);
        Route::delete('/spare-parts/{sparePart}', [SparePartController::class, 'destroy']);

        Route::get('/favorites', [FavoriteController::class, 'index']);
        Route::post('/favorites/{vehicle}/toggle', [FavoriteController::class, 'toggle']);

        Route::get('/saved-searches', [SavedSearchController::class, 'index']);
        Route::post('/saved-searches', [SavedSearchController::class, 'store']);
        Route::delete('/saved-searches/{savedSearch}', [SavedSearchController::class, 'destroy']);

        // Mon Parc & Constats
        Route::get('/park/lookup', [ParkVehicleController::class, 'lookup']);
        Route::get('/park/clients', [ParkVehicleController::class, 'searchClients']);
        Route::get('/park/client-vehicles', [ParkVehicleController::class, 'clientVehicles']);
        Route::get('/park/vehicles', [ParkVehicleController::class, 'index']);
        Route::post('/park/vehicles', [ParkVehicleController::class, 'store']);
        Route::get('/park/vehicles/{parkVehicle}', [ParkVehicleController::class, 'show']);
        Route::get('/park/vehicles/{parkVehicle}/qr-print-url', [ParkVehicleController::class, 'qrPrintUrl']);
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
        Route::post('/quotes/voice-draft', [QuoteController::class, 'voiceDraft']);
        Route::get('/quotes/{quote}', [QuoteController::class, 'show'])->whereNumber('quote');
        Route::get('/quotes/{quote}/pdf-url', [QuoteController::class, 'pdfUrl'])->whereNumber('quote');
        Route::put('/quotes/{quote}', [QuoteController::class, 'update'])->whereNumber('quote');
        Route::post('/quotes/{quote}/validate', [QuoteController::class, 'validateQuote'])->whereNumber('quote');
        Route::post('/quotes/{quote}/payment', [QuoteController::class, 'addPayment'])->whereNumber('quote');
        Route::delete('/quotes/{quote}', [QuoteController::class, 'destroy'])->whereNumber('quote');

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

        Route::post('/device-tokens', [\App\Http\Controllers\Api\DeviceTokenController::class, 'store']);
        Route::patch('/device-tokens/preferences', [\App\Http\Controllers\Api\DeviceTokenController::class, 'updatePreferences']);
        Route::delete('/device-tokens', [\App\Http\Controllers\Api\DeviceTokenController::class, 'destroy']);

        Route::get('/advice', [AdviceController::class, 'index']);

        // Gestion des garages (multi-garages par utilisateur) & demandes de devis
        Route::get('/my-garages', [GarageController::class, 'myGarages']);
        Route::post('/garages', [GarageController::class, 'store']);
        Route::post('/garages/{garage}', [GarageController::class, 'update'])->whereNumber('garage');
        Route::put('/garages/{garage}', [GarageController::class, 'update'])->whereNumber('garage');
        Route::delete('/garages/{garage}', [GarageController::class, 'destroy'])->whereNumber('garage');
        Route::post('/garages/{garageId}/quote-request', [GarageController::class, 'requestQuote'])->whereNumber('garageId');

        // Rendez-vous garages
        Route::get('/appointments', [GarageController::class, 'appointments']);
        Route::post('/appointments', [GarageController::class, 'storeAppointment']);
        Route::patch('/appointments/{appointment}', [GarageController::class, 'updateAppointment']);

        // Inspections pré-achat
        Route::get('/inspections', [InspectionController::class, 'index']);
        Route::post('/vehicles/{vehicle}/inspections', [InspectionController::class, 'store']);
        Route::post('/inspections/{inspection}/complete', [InspectionController::class, 'complete']);

        // Back-Office Administrateur (protégé)
        Route::middleware('admin')->prefix('admin')->group(function () {
            Route::get('/me', [AdminController::class, 'me']);
            Route::post('/logout', [AdminController::class, 'logout']);
            Route::get('/dashboard', [AdminController::class, 'dashboard']);

            Route::get('/users', [AdminController::class, 'users']);
            Route::patch('/users/{user}', [AdminController::class, 'updateUser']);
            Route::delete('/users/{user}', [AdminController::class, 'destroyUser']);

            Route::get('/vehicles', [AdminController::class, 'vehicles']);
            Route::patch('/vehicles/{vehicle}', [AdminController::class, 'updateVehicle']);
            Route::delete('/vehicles/{vehicle}', [AdminController::class, 'destroyVehicle']);

            Route::get('/spare-parts', [AdminController::class, 'spareParts']);
            Route::patch('/spare-parts/{sparePart}', [AdminController::class, 'updateSparePart']);
            Route::delete('/spare-parts/{sparePart}', [AdminController::class, 'destroySparePart']);

            Route::get('/garages', [AdminController::class, 'garages']);
            Route::patch('/garages/{garage}', [AdminController::class, 'updateGarage']);

            Route::get('/appointments', [AdminController::class, 'appointments']);
            Route::patch('/appointments/{appointment}', [AdminController::class, 'updateAppointment']);

            Route::get('/inspections', [AdminController::class, 'inspections']);
            Route::patch('/inspections/{inspection}', [AdminController::class, 'updateInspection']);

            Route::get('/brands', [AdminController::class, 'brands']);
            Route::post('/brands', [AdminController::class, 'storeBrand']);
            Route::put('/brands/{brand}', [AdminController::class, 'updateBrand']);
            Route::delete('/brands/{brand}', [AdminController::class, 'destroyBrand']);
            Route::post('/brands/{brand}/models', [AdminController::class, 'storeModel']);
            Route::delete('/models/{carModel}', [AdminController::class, 'destroyModel']);

            Route::get('/advice', [AdminController::class, 'advice']);
            Route::post('/advice', [AdminController::class, 'storeAdvice']);
            Route::put('/advice/{adviceArticle}', [AdminController::class, 'updateAdvice']);
            Route::delete('/advice/{adviceArticle}', [AdminController::class, 'destroyAdvice']);

            Route::get('/settings', [AdminController::class, 'settings']);
            Route::post('/settings', [AdminController::class, 'updateSettings']);

            Route::get('/home-cards', [AdminController::class, 'homeCards']);
            Route::post('/home-cards', [AdminController::class, 'storeHomeCard']);
            Route::put('/home-cards/{homeCard}', [AdminController::class, 'updateHomeCard']);
            Route::delete('/home-cards/{homeCard}', [AdminController::class, 'destroyHomeCard']);
        });
    });
});
