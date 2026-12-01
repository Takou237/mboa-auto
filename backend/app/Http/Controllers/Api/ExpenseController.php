<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Expense;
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

        return response()->json([
            'expenses' => $expenses,
            'summary' => [
                'total_all_fcfa' => (int) $totalAll,
                'total_month_fcfa' => (int) $totalMonth,
                'count' => $expenses->count(),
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
            'expense_date' => ['required', 'date'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ]);

        $expense = Expense::create([
            'user_id' => $request->user()->id,
            'park_vehicle_id' => $validated['park_vehicle_id'] ?? null,
            'category' => $validated['category'],
            'title' => $validated['title'],
            'amount_fcfa' => $validated['amount_fcfa'],
            'expense_date' => $validated['expense_date'],
            'notes' => $validated['notes'] ?? null,
        ]);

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
