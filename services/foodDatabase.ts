import { FoodDatabaseEntry, FoodItem } from '../types';

const STORAGE_KEY = 'zenhealth_food_db_v1';

/** Seed nutrition values are approximate per typical serving */
const SEED_FOODS: FoodDatabaseEntry[] = [
  { id: 'seed-rice', name: '白米饭', nameAliases: ['rice', '米饭'], calories: 206, protein: 4.3, carbs: 44.5, fat: 0.4, servingSize: '150g', source: 'seed', updatedAt: 0 },
  { id: 'seed-brown-rice', name: '糙米饭', nameAliases: ['brown rice'], calories: 215, protein: 5, carbs: 45, fat: 1.6, servingSize: '150g', source: 'seed', updatedAt: 0 },
  { id: 'seed-egg', name: '水煮蛋', nameAliases: ['boiled egg', '鸡蛋'], calories: 78, protein: 6.3, carbs: 0.6, fat: 5.3, servingSize: '1个(50g)', source: 'seed', updatedAt: 0 },
  { id: 'seed-chicken', name: '鸡胸肉', nameAliases: ['chicken breast'], calories: 165, protein: 31, carbs: 0, fat: 3.6, servingSize: '100g', source: 'seed', updatedAt: 0 },
  { id: 'seed-beef', name: '瘦牛肉', nameAliases: ['beef'], calories: 250, protein: 26, carbs: 0, fat: 15, servingSize: '100g', source: 'seed', updatedAt: 0 },
  { id: 'seed-salmon', name: '三文鱼', nameAliases: ['salmon'], calories: 208, protein: 20, carbs: 0, fat: 13, servingSize: '100g', source: 'seed', updatedAt: 0 },
  { id: 'seed-broccoli', name: '西兰花', nameAliases: ['broccoli'], calories: 55, protein: 3.7, carbs: 11, fat: 0.6, servingSize: '150g', source: 'seed', updatedAt: 0 },
  { id: 'seed-apple', name: '苹果', nameAliases: ['apple'], calories: 95, protein: 0.5, carbs: 25, fat: 0.3, servingSize: '1个中等', source: 'seed', updatedAt: 0 },
  { id: 'seed-banana', name: '香蕉', nameAliases: ['banana'], calories: 105, protein: 1.3, carbs: 27, fat: 0.4, servingSize: '1根', source: 'seed', updatedAt: 0 },
  { id: 'seed-milk', name: '全脂牛奶', nameAliases: ['milk'], calories: 149, protein: 7.7, carbs: 12, fat: 8, servingSize: '250ml', source: 'seed', updatedAt: 0 },
  { id: 'seed-yogurt', name: '原味酸奶', nameAliases: ['yogurt'], calories: 100, protein: 9, carbs: 8, fat: 3.5, servingSize: '150g', source: 'seed', updatedAt: 0 },
  { id: 'seed-tofu', name: '豆腐', nameAliases: ['tofu'], calories: 76, protein: 8, carbs: 1.9, fat: 4.8, servingSize: '100g', source: 'seed', updatedAt: 0 },
  { id: 'seed-noodles', name: '汤面', nameAliases: ['noodles', '拉面'], calories: 380, protein: 12, carbs: 58, fat: 10, servingSize: '1碗', source: 'seed', updatedAt: 0 },
  { id: 'seed-dumpling', name: '猪肉饺子', nameAliases: ['dumpling', '饺子'], calories: 280, protein: 12, carbs: 32, fat: 12, servingSize: '6个', source: 'seed', updatedAt: 0 },
  { id: 'seed-kungpao', name: '宫保鸡丁', nameAliases: ['kung pao chicken'], calories: 420, protein: 28, carbs: 22, fat: 24, servingSize: '1份', source: 'seed', updatedAt: 0 },
  { id: 'seed-salad', name: '蔬菜沙拉', nameAliases: ['salad'], calories: 120, protein: 3, carbs: 12, fat: 7, servingSize: '1碗', source: 'seed', updatedAt: 0 },
  { id: 'seed-burger', name: '汉堡', nameAliases: ['burger', 'hamburger'], calories: 540, protein: 25, carbs: 45, fat: 29, servingSize: '1个', source: 'seed', updatedAt: 0 },
  { id: 'seed-pizza', name: '披萨片', nameAliases: ['pizza'], calories: 285, protein: 12, carbs: 36, fat: 10, servingSize: '1片', source: 'seed', updatedAt: 0 },
  { id: 'seed-fries', name: '薯条', nameAliases: ['french fries'], calories: 365, protein: 4, carbs: 48, fat: 17, servingSize: '中份', source: 'seed', updatedAt: 0 },
  { id: 'seed-latte', name: '拿铁咖啡', nameAliases: ['latte'], calories: 190, protein: 9, carbs: 18, fat: 9, servingSize: '大杯', source: 'seed', updatedAt: 0 },
  { id: 'seed-oatmeal', name: '燕麦粥', nameAliases: ['oatmeal'], calories: 150, protein: 5, carbs: 27, fat: 3, servingSize: '1碗', source: 'seed', updatedAt: 0 },
  { id: 'seed-stirfry', name: '青菜炒肉', nameAliases: ['stir fry'], calories: 320, protein: 22, carbs: 14, fat: 18, servingSize: '1份', source: 'seed', updatedAt: 0 },
];

function normalize(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, ' ');
}

function loadUserEntries(): FoodDatabaseEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as FoodDatabaseEntry[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveUserEntries(entries: FoodDatabaseEntry[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
}

export function getAllFoodEntries(): FoodDatabaseEntry[] {
  const user = loadUserEntries();
  const map = new Map<string, FoodDatabaseEntry>();
  for (const item of SEED_FOODS) map.set(normalize(item.name), item);
  for (const item of user) map.set(normalize(item.name), item);
  return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name, 'zh'));
}

export function findLocalFood(query: string): FoodDatabaseEntry | null {
  const q = normalize(query);
  if (!q) return null;
  const all = getAllFoodEntries();

  const exact = all.find(
    (f) => normalize(f.name) === q || f.nameAliases?.some((a) => normalize(a) === q)
  );
  if (exact) return exact;

  const partial = all.find(
    (f) =>
      normalize(f.name).includes(q) ||
      q.includes(normalize(f.name)) ||
      f.nameAliases?.some((a) => normalize(a).includes(q) || q.includes(normalize(a)))
  );
  return partial ?? null;
}

export function searchLocalFoods(query: string, limit = 12): FoodDatabaseEntry[] {
  const q = normalize(query);
  if (!q) return getAllFoodEntries().slice(0, limit);
  return getAllFoodEntries()
    .filter(
      (f) =>
        normalize(f.name).includes(q) ||
        f.nameAliases?.some((a) => normalize(a).includes(q))
    )
    .slice(0, limit);
}

export function upsertFoodEntry(
  entry: Omit<FoodDatabaseEntry, 'id' | 'updatedAt'> & { id?: string }
): FoodDatabaseEntry {
  const user = loadUserEntries();
  const id = entry.id || `user-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const next: FoodDatabaseEntry = {
    ...entry,
    id,
    updatedAt: Date.now(),
  };
  const idx = user.findIndex((u) => normalize(u.name) === normalize(next.name));
  if (idx >= 0) user[idx] = next;
  else user.unshift(next);
  saveUserEntries(user);
  return next;
}

export function foodEntryToItem(entry: FoodDatabaseEntry, advice = ''): FoodItem {
  const healthScore = Math.max(
    1,
    Math.min(10, Math.round(10 - entry.fat / 8 - Math.max(0, entry.calories - 350) / 120 + entry.protein / 12))
  );
  return {
    name: entry.name,
    calories: Math.round(entry.calories),
    protein: Math.round(entry.protein * 10) / 10,
    carbs: Math.round(entry.carbs * 10) / 10,
    fat: Math.round(entry.fat * 10) / 10,
    healthScore,
    advice: advice || `参考份量：${entry.servingSize}（来源：${entry.source === 'web' ? '联网检索' : entry.source === 'user' ? '本地库' : '内置库'}）`,
    servingSize: entry.servingSize,
    source: entry.source === 'web' ? 'web' : 'database',
    confidence: entry.source === 'seed' ? 0.85 : 0.75,
  };
}

interface OpenFoodFactsProduct {
  product_name?: string;
  product_name_en?: string;
  product_name_zh?: string;
  nutriments?: {
    'energy-kcal_100g'?: number;
    'energy-kcal_serving'?: number;
    proteins_100g?: number;
    proteins_serving?: number;
    carbohydrates_100g?: number;
    carbohydrates_serving?: number;
    fat_100g?: number;
    fat_serving?: number;
  };
  serving_size?: string;
  image_front_small_url?: string;
}

/** Search Open Food Facts (no API key). Returns normalized entries and optionally caches them. */
export async function searchFoodOnline(
  query: string,
  options: { limit?: number; cache?: boolean } = {}
): Promise<FoodDatabaseEntry[]> {
  const limit = options.limit ?? 8;
  const q = query.trim();
  if (!q) return [];

  const url =
    `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(q)}` +
    `&search_simple=1&action=process&json=1&page_size=${limit}` +
    `&fields=product_name,product_name_en,product_name_zh,nutriments,serving_size,image_front_small_url,code`;

  const res = await fetch(url, {
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) throw new Error(`联网搜索失败 (${res.status})`);

  const data = (await res.json()) as { products?: OpenFoodFactsProduct[] };
  const products = data.products || [];

  const results: FoodDatabaseEntry[] = [];
  for (const p of products) {
    const name = p.product_name_zh || p.product_name || p.product_name_en;
    const n = p.nutriments || {};
    const calories = n['energy-kcal_serving'] ?? n['energy-kcal_100g'];
    if (!name || calories == null || Number.isNaN(Number(calories))) continue;

    const useServing = n['energy-kcal_serving'] != null;
    const entry: FoodDatabaseEntry = {
      id: `off-${normalize(name).slice(0, 40)}-${Math.round(Number(calories))}`,
      name: name.trim(),
      calories: Math.round(Number(calories)),
      protein: Math.round(Number((useServing ? n.proteins_serving : n.proteins_100g) ?? 0) * 10) / 10,
      carbs: Math.round(Number((useServing ? n.carbohydrates_serving : n.carbohydrates_100g) ?? 0) * 10) / 10,
      fat: Math.round(Number((useServing ? n.fat_serving : n.fat_100g) ?? 0) * 10) / 10,
      servingSize: p.serving_size || (useServing ? '1 serving' : '100g'),
      source: 'web',
      updatedAt: Date.now(),
    };
    results.push(entry);
    if (options.cache !== false) upsertFoodEntry(entry);
  }

  // Also try USDA-style fallback via Open Food Facts English search if Chinese query returned little
  if (results.length < 2 && /[\u4e00-\u9fff]/.test(q)) {
    // keep local partial matches as soft fallback below
  }

  return results;
}

/** Merge vision estimate with local/web database for more stable calorie prediction */
export function mergeFoodEstimates(vision: FoodItem, db?: FoodDatabaseEntry | null): FoodItem {
  if (!db) {
    return { ...vision, source: 'vision', confidence: vision.confidence ?? 0.6 };
  }

  // Weighted blend: vision for portion cues, DB for nutrient density baselines
  const wVision = 0.45;
  const wDb = 0.55;
  const blend = (a: number, b: number) => Math.round((a * wVision + b * wDb) * 10) / 10;

  return {
    name: vision.name || db.name,
    calories: Math.round(vision.calories * wVision + db.calories * wDb),
    protein: blend(vision.protein, db.protein),
    carbs: blend(vision.carbs, db.carbs),
    fat: blend(vision.fat, db.fat),
    healthScore: vision.healthScore,
    advice: `${vision.advice}（已与「${db.name}」营养库校准，份量参考 ${db.servingSize}）`,
    servingSize: vision.servingSize || db.servingSize,
    source: 'merged',
    confidence: 0.82,
  };
}

export async function enrichFoodWithDatabase(vision: FoodItem): Promise<FoodItem> {
  let local = findLocalFood(vision.name);
  if (!local) {
    try {
      const online = await searchFoodOnline(vision.name, { limit: 3, cache: true });
      local = online[0] || null;
    } catch (err) {
      console.warn('Online food enrich failed:', err);
    }
  }
  const merged = mergeFoodEstimates(vision, local);
  // Persist merged estimate under vision dish name for future predictions
  upsertFoodEntry({
    name: merged.name,
    calories: merged.calories,
    protein: merged.protein,
    carbs: merged.carbs,
    fat: merged.fat,
    servingSize: merged.servingSize || '1份',
    source: 'user',
    nameAliases: local ? [local.name] : undefined,
  });
  return merged;
}

export function getDatabaseStats() {
  const all = getAllFoodEntries();
  return {
    total: all.length,
    seed: all.filter((f) => f.source === 'seed').length,
    web: all.filter((f) => f.source === 'web').length,
    user: all.filter((f) => f.source === 'user').length,
  };
}
