<?php

namespace App\Http\Controllers\Api\Admin;

use App\Exceptions\ApiException;
use App\Http\Controllers\Controller;
use App\Models\Brand;
use App\Models\Category;
use App\Models\Supplier;
use App\Models\VehicleMake;
use App\Models\VehicleModel;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

/** CRUD for categories, brands, suppliers, vehicle makes and vehicle models (one route set per "kind"). */
class ReferenceDataController extends Controller
{
    private function config(string $kind): array
    {
        return match ($kind) {
            'categories' => ['model' => Category::class, 'slug' => true, 'usedBy' => 'products', 'rules' => fn ($id) => [
                'name' => ['required', 'string', 'max:120', Rule::unique('categories', 'name')->ignore($id)],
                'description' => ['nullable', 'string', 'max:1000'], 'sort_order' => ['sometimes', 'integer', 'min:0']]],
            'brands' => ['model' => Brand::class, 'slug' => true, 'usedBy' => 'products', 'rules' => fn ($id) => [
                'name' => ['required', 'string', 'max:120', Rule::unique('brands', 'name')->ignore($id)], 'logo' => ['nullable', 'string', 'max:255']]],
            'suppliers' => ['model' => Supplier::class, 'slug' => false, 'usedBy' => null, 'rules' => fn ($id) => [
                'name' => ['required', 'string', 'max:150', Rule::unique('suppliers', 'name')->ignore($id)], 'phone' => ['nullable', 'string', 'regex:'.\App\Support\Phone::REGEX],
                'email' => ['nullable', 'email', 'max:190'], 'address' => ['nullable', 'string', 'max:255']]],
            'vehicle-makes' => ['model' => VehicleMake::class, 'slug' => false, 'usedBy' => 'models', 'rules' => fn ($id) => [
                'name' => ['required', 'string', 'max:120', Rule::unique('vehicle_makes', 'name')->ignore($id)], 'logo' => ['nullable', 'string', 'max:255']]],
            'vehicle-models' => ['model' => VehicleModel::class, 'slug' => false, 'usedBy' => 'products', 'rules' => fn ($id) => [
                'make_id' => ['required', 'integer', 'exists:vehicle_makes,id'], 'model_name' => ['required', 'string', 'max:150'], 'engine' => ['nullable', 'string', 'max:80'],
                'year_from' => ['required', 'integer', 'between:1950,2100'], 'year_to' => ['nullable', 'integer', 'between:1950,2100', 'gte:year_from']]],
            default => abort(404),
        };
    }

    private function slugFor(string $model, string $name, ?int $ignore = null): string
    {
        $base = Str::slug($name) ?: 'item';
        $slug = $base;
        for ($i = 2; $model::where('slug', $slug)->when($ignore, fn ($q) => $q->where('id', '!=', $ignore))->exists(); $i++) {
            $slug = "$base-$i";
        }

        return $slug;
    }

    public function index(string $kind)
    {
        $c = $this->config($kind);
        $q = $c['model']::query();
        if ($kind === 'vehicle-models') {
            $q->with('make:id,name');
        }

        return response()->json(['data' => $q->orderBy($kind === 'vehicle-models' ? 'make_id' : 'name')->get()]);
    }

    public function store(Request $request, string $kind)
    {
        $c = $this->config($kind);
        $data = $request->validate($c['rules'](null));
        if ($c['slug']) {
            $data['slug'] = $this->slugFor($c['model'], $data['name']);
        }
        try {
            $item = $c['model']::create($data);
        } catch (\Illuminate\Database\UniqueConstraintViolationException) {
            throw new ApiException('Cet élément existe déjà.', 'duplicate', 409);
        }

        return response()->json(['data' => $item], 201);
    }

    public function update(Request $request, string $kind, int $id)
    {
        $c = $this->config($kind);
        $item = $c['model']::findOrFail($id);
        $data = $request->validate($c['rules']($id));
        if ($c['slug'] && $data['name'] !== $item->name) {
            $data['slug'] = $this->slugFor($c['model'], $data['name'], $id);
        }
        try {
            $item->update($data);
        } catch (\Illuminate\Database\UniqueConstraintViolationException) {
            throw new ApiException('Cet élément existe déjà.', 'duplicate', 409);
        }

        return response()->json(['data' => $item->refresh()]);
    }

    /** Refuses to delete something still used (products, models...) instead of letting the FK explode. */
    public function destroy(string $kind, int $id)
    {
        $c = $this->config($kind);
        $item = $c['model']::findOrFail($id);
        if ($c['usedBy'] && $item->{$c['usedBy']}()->exists()) {
            throw new ApiException('Impossible de supprimer : cet élément est encore utilisé.', 'in_use', 409);
        }
        $item->delete();

        return response()->noContent();
    }
}
