import { getSupabase } from "./supabase.js";
import { amenitiesFor, menuCategories, searchTerms, shopsFor } from "./nearby-menu-matching.js";

export const SEARCH_RADIUS_METERS = 2000;
export const WIDER_RADIUS_METERS = 5000;

const STATEMENT_TIMEOUT = "57014";
const WALK_METERS_PER_MINUTE = 67;
const STRAIGHT_TO_WALK_FACTOR = 1.3;

export async function searchDatabase(origin, menus, similar, radius = SEARCH_RADIUS_METERS, termsFor = searchTerms, categoriesOf = menuCategories) {
	const supabase = await getSupabase();
	if (!supabase) {
		throw new Error("Supabase 가 연결되지 않았어요.");
	}
	const params = {
		p_lat: origin.lat,
		p_lng: origin.lng,
		p_radius: radius,
		p_terms: [...new Set(menus.flatMap(termsFor))],
		p_amenities: amenitiesFor(menus),
		p_shops: shopsFor(menus),
		p_similar_amenities: similar ? similar.amenities : [],
		p_similar_cuisine: similar ? similar.cuisine : null,
		p_categories: categoriesOf(menus),
	};
	const call = () => supabase.rpc("nearby_places", params).abortSignal(AbortSignal.timeout(8000));
	let { data, error } = await call();
	// 처음 찾거나 넓게 찾으면 DB가 문장 시간 초과(57014)로 끊기도 해요. 끊긴 부름이 캐시를 데워 두어서 바로 한 번 더 부르면 대개 돼요.
	if (error?.code === STATEMENT_TIMEOUT) {
		({ data, error } = await call());
	}
	if (error) {
		throw error;
	}
	return data.map((row) => ({
		name: row.name,
		amenity: row.amenity,
		shop: row.shop,
		lat: row.lat,
		lng: row.lng,
		distance: row.distance,
		walkMinutes: walkMinutes(row.distance),
		phone: formatPhone(row.phone),
		address: row.address ?? "",
		matched: row.matched,
		officialVisits: row.official_visits ?? 0,
		category: row.category,
	}));
}

export function walkMinutes(straightMeters) {
	return Math.max(1, Math.round((straightMeters * STRAIGHT_TO_WALK_FACTOR) / WALK_METERS_PER_MINUTE));
}

export function formatPhone(raw) {
	return (raw ?? "").replace(/^\+82[\s-]*/, "0").replace(/[\s.]+/g, "-");
}
