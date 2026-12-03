<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Expense;
use App\Models\ParkVehicle;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ExpenseController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $userId = $request->user()->id;

        $query = Expense::query()
            ->where('user_id', $userId)
            ->with(['parkVehicle:id,vehicle_code,brand_name,model_name,plate_number']);

        if ($request->filled('park_vehicle_id')) {
            $query->where('park_vehicle_id', (int) $request->input('park_vehicle_id'));
        }
        if ($request->filled('category')) {
            $query->where('category', $request->string('category'));
        }

        $expenses = $query->latest('expense_date')->latest('id')->get();

        $allUserExpenses = Expense::where('user_id', $userId)->get(['amount_fcfa', 'expense_date', 'category']);
        $totalAll = $allUserExpenses->sum('amount_fcfa');
        $monthPrefix = now()->format('Y-m');
        $totalMonth = $allUserExpenses
            ->filter(fn ($e) => str_starts_with((string) $e->expense_date, $monthPrefix))
            ->sum('amount_fcfa');

        // Fuel consumption stats (L/100km) across filtered fuel expenses with liters + odometer_km
        $fuelEntries = $expenses
            ->filter(fn ($e) => $e->category === 'carburant' && $e->liters > 0 && $e->odometer_km > 0)
            ->sortBy('odometer_km')
            ->values();

        $segments = [];
        for ($i = 1; $i < $fuelEntries->count(); $i++) {
            $prev = $fuelEntries[$i - 1];
            $curr = $fuelEntries[$i];
            $dist = $curr->odometer_km - $prev->odometer_km;
            if ($dist > 0) {
                $lPer100 = round(($curr->liters / $dist) * 100, 2);
                $segments[] = [
                    'date' => $curr->expense_date,
                    'distance_km' => $dist,
                    'liters' => (float) $curr->liters,
                    'l_per_100km' => $lPer100,
                ];
            }
        }

        $avgLPer100 = count($segments) > 0
            ? round(collect($segments)->avg('l_per_100km'), 2)
            : null;
        $latestLPer100 = count($segments) > 0 ? $segments[count($segments) - 1]['l_per_100km'] : null;
        $overconsumptionAlert = ($avgLPer100 && $latestLPer100 && count($segments) >= 2)
            ? $latestLPer100 > ($avgLPer100 * 1.2)
            : false;

        return response()->json([
            'expenses' => $expenses,
            'summary' => [
                'total_all_fcfa' => (int) $totalAll,
                'total_month_fcfa' => (int) $totalMonth,
                'count' => $expenses->count(),
            ],
            'fuel_stats' => [
                'avg_l_per_100km' => $avgLPer100,
                'latest_l_per_100km' => $latestLPer100,
                'overconsumption_alert' => $overconsumptionAlert,
                'segments' => $segments,
            ],
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'park_vehicle_id' => ['nullable', 'exists:park_vehicles,id'],
            'category' => ['required', 'string', 'max:50'],
            'title' => ['required', 'string', 'max:180'],
            'amount_fcfa' => ['required', 'integer', 'min:1'],
            'liters' => ['nullable', 'numeric', 'min:0.1', 'max:1000'],
            'odometer_km' => ['nullable', 'integer', 'min:0', 'max:2000000'],
            'expense_date' => ['required', 'date'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ]);

        $expense = Expense::create([
            'user_id' => $request->user()->id,
            'park_vehicle_id' => $validated['park_vehicle_id'] ?? null,
            'category' => $validated['category'],
            'title' => $validated['title'],
            'amount_fcfa' => $validated['amount_fcfa'],
            'liters' => $validated['liters'] ?? null,
            'odometer_km' => $validated['odometer_km'] ?? null,
            'expense_date' => $validated['expense_date'],
            'notes' => $validated['notes'] ?? null,
        ]);

        if (! empty($validated['park_vehicle_id']) && ! empty($validated['odometer_km'])) {
            $vehicle = ParkVehicle::where('id', $validated['park_vehicle_id'])
                ->where('user_id', $request->user()->id)
                ->first();
            if ($vehicle && $validated['odometer_km'] > $vehicle->mileage_km) {
                $vehicle->update(['mileage_km' => $validated['odometer_km']]);
            }
        }

        $expense->load('parkVehicle:id,vehicle_code,brand_name,model_name,plate_number');

        return response()->json(['expense' => $expense], 201);
    }

    public function destroy(Request $request, Expense $expense): JsonResponse
    {
        if ($expense->user_id !== $request->user()->id) {
            return response()->json(['message' => 'Non autorisé.'], 403);
        }

        $expense->delete();

        return response()->json(['message' => 'Dépense supprimée.']);
    }
}
