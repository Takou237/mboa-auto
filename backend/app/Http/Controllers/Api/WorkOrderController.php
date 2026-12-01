<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\WorkOrder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class WorkOrderController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = WorkOrder::query()
            ->where('user_id', $request->user()->id)
            ->with([
                'parkVehicle:id,vehicle_code,brand_name,model_name,plate_number',
                'quote:id,quote_number,total_fcfa,advance_paid_fcfa,payment_status',
            ]);

        if ($request->filled('category')) {
            $query->where('category', $request->string('category'));
        }
        if ($request->filled('park_vehicle_id')) {
            $query->where('park_vehicle_id', (int) $request->input('park_vehicle_id'));
        }

        return response()->json(['works' => $query->latest()->get()]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'park_vehicle_id' => ['nullable', 'exists:park_vehicles,id'],
            'category' => ['required', 'string', 'max:50'],
            'title' => ['required', 'string', 'max:180'],
            'description' => ['nullable', 'string', 'max:2000'],
            'progress_status' => ['nullable', 'in:planned,in_progress,done'],
        ]);

        $work = WorkOrder::create([
            'user_id' => $request->user()->id,
            'park_vehicle_id' => $validated['park_vehicle_id'] ?? null,
            'category' => $validated['category'],
            'title' => $validated['title'],
            'description' => $validated['description'] ?? null,
            'progress_status' => $validated['progress_status'] ?? 'planned',
        ]);

        $work->load([
            'parkVehicle:id,vehicle_code,brand_name,model_name,plate_number',
            'quote:id,quote_number,total_fcfa,advance_paid_fcfa,payment_status',
        ]);

        return response()->json(['work' => $work], 201);
    }

    public function update(Request $request, WorkOrder $workOrder): JsonResponse
    {
        if ($workOrder->user_id !== $request->user()->id) {
            return response()->json(['message' => 'Non autorisé.'], 403);
        }

        $validated = $request->validate([
            'category' => ['sometimes', 'string', 'max:50'],
            'title' => ['sometimes', 'string', 'max:180'],
            'description' => ['nullable', 'string', 'max:2000'],
            'progress_status' => ['sometimes', 'in:planned,in_progress,done'],
        ]);

        if (isset($validated['progress_status'])) {
            if ($validated['progress_status'] === 'in_progress' && ! $workOrder->started_at) {
                $validated['started_at'] = now();
            }
            if ($validated['progress_status'] === 'done') {
                $validated['completed_at'] = now();
            }
        }

        $workOrder->update($validated);

        return response()->json([
            'work' => $workOrder->fresh([
                'parkVehicle:id,vehicle_code,brand_name,model_name,plate_number',
                'quote:id,quote_number,total_fcfa,advance_paid_fcfa,payment_status',
            ]),
        ]);
    }

    public function destroy(Request $request, WorkOrder $workOrder): JsonResponse
    {
        if ($workOrder->user_id !== $request->user()->id) {
            return response()->json(['message' => 'Non autorisé.'], 403);
        }

        $workOrder->delete();

        return response()->json(['message' => 'Travail supprimé.']);
    }
}
