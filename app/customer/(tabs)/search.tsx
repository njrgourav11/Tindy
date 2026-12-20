import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { DishArt } from '@/components/DishArt';
import { DishRow } from '@/components/DishRow';
import { Icon } from '@/components/Icon';
import { RatingPill } from '@/components/RestaurantCard';
import { Screen } from '@/components/Screen';
import { T } from '@/components/Text';
import { Chip, EmptyState, Row, SectionTitle, Toggle } from '@/components/ui';
import { VegMark } from '@/components/VegMark';
import { useCatalog, useRestaurantViews } from '@/store/selectors';
import { useStore } from '@/store/useStore';
import { TOUCH, useTheme } from '@/theme';

const POPULAR = ['Biryani', 'Chhena poda', 'Momos', 'Thali', 'Pizza', 'Dahi bara', 'Prawn'];

export default function Search() {
  const t = useTheme();
  const cat = useCatalog();
  const views = useRestaurantViews();
  const vegOnly = useStore((s) => s.vegOnly);
  const setVegOnly = useStore((s) => s.setVegOnly);
  const recent = useStore((s) => s.recentSearches);
  const addRecent = useStore((s) => s.addRecentSearch);
  const clearRecent = useStore((s) => s.clearRecentSearches);
  const [q, setQ] = useState('');
  const query = q.trim().toLowerCase();

  /** Every searchable name, once: restaurants, cuisines, categories and dishes. */
  const terms = useMemo(() => {
    const set = new Map<string, 'store' | 'search'>();
    cat.restaurants.forEach((r) => {
      set.set(r.name, 'store');
      r.cuisine.split(' · ').forEach((c) => { if (!set.has(c)) set.set(c, 'search'); });
    });
    cat.categories.forEach((c) => { if (!set.has(c.label)) set.set(c.label, 'search'); });
    cat.dishes.forEach((d) => { if (!set.has(d.name)) set.set(d.name, 'search'); });
    return [...set.entries()].map(([label, icon]) => ({ label, icon }));
  }, [cat.restaurants, cat.categories, cat.dishes]);

  const suggestions = useMemo(() => {
    if (query.length < 1) return [];
    const starts = terms.filter((x) => x.label.toLowerCase().split(/[\s(]+/).some((w) => w.startsWith(query)) || x.label.toLowerCase().startsWith(query));
    const contains = query.length >= 2 ? terms.filter((x) => !starts.includes(x) && x.label.toLowerCase().includes(query)) : [];
    return [...starts, ...contains].filter((x) => x.label.toLowerCase() !== query).slice(0, 6);
  }, [terms, query]);

  const pick = (term: string) => {
    setQ(term);
    addRecent(term);
  };

  const { restaurants, dishes } = useMemo(() => {
    if (query.length < 2) return { restaurants: [], dishes: [] };
    const restaurants = views.filter((v) =>
      `${v.restaurant.name} ${v.restaurant.cuisine} ${v.restaurant.area}`.toLowerCase().includes(query),
    );
    const dishes = cat.dishes
      .filter((d) => (vegOnly ? d.veg : true))
      .filter((d) => `${d.name} ${d.description} ${d.section}`.toLowerCase().includes(query))
      .map((d) => ({ dish: d, view: views.find((v) => v.restaurant.id === d.restaurantId) }))
      .filter((x) => !!x.view)
      .sort((a, b) => Number(b.view!.orderable) - Number(a.view!.orderable) || a.view!.distanceKm - b.view!.distanceKm)
      .slice(0, 20);
    return { restaurants, dishes };
  }, [query, views, cat.dishes, vegOnly]);

  return (
    <Screen>
      <View style={[styles.box, { backgroundColor: t.c.card, borderColor: t.c.pink }]}>
        <Icon name="search" size={20} color={t.c.textDim} />
        <TextInput
          value={q}
          onChangeText={setQ}
          autoFocus
          placeholder="Search dishes or restaurants"
          placeholderTextColor={t.c.textFaint}
          returnKeyType="search"
          onSubmitEditing={() => addRecent(q)}
          accessibilityLabel="Search"
          style={[styles.input, { color: t.c.text, fontFamily: t.fonts.medium }]}
        />
        {q ? (
          <Pressable accessibilityLabel="Clear search" onPress={() => setQ('')} style={styles.clear} hitSlop={8}>
            <Icon name="x" size={18} color={t.c.textDim} />
          </Pressable>
        ) : null}
      </View>
      <Row between style={{ marginTop: 6 }}>
        <Row gap={8}>
          <VegMark veg />
          <T w="semibold">Veg only</T>
        </Row>
        <Toggle value={vegOnly} onChange={setVegOnly} label="Veg only" />
      </Row>

      {suggestions.length > 0 ? (
        <View style={[styles.suggest, { backgroundColor: t.c.card }]} accessibilityLabel="Suggestions">
          {suggestions.map((sug, i) => (
            <Pressable
              key={sug.label}
              accessibilityRole="button"
              accessibilityLabel={`Search for ${sug.label}`}
              onPress={() => pick(sug.label)}
              style={({ pressed }) => [styles.sugRow, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: t.c.border }, { opacity: pressed ? 0.7 : 1 }]}
            >
              <Icon name={sug.icon} size={16} color={t.c.textDim} />
              <Highlight text={sug.label} query={query} />
              <Icon name="chevron-right" size={16} color={t.c.textFaint} />
            </Pressable>
          ))}
        </View>
      ) : null}

      {query.length < 2 ? (
        <>
          {query.length === 0 && recent.length > 0 ? (
            <>
              <SectionTitle title="Recent searches" action="Clear" onAction={clearRecent} />
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {recent.map((p) => <Chip key={p} label={p} icon={<Icon name="clock" size={14} color={t.c.textDim} />} onPress={() => pick(p)} />)}
              </View>
            </>
          ) : null}
          {query.length === 0 ? (
            <>
              <SectionTitle title="Popular in Berhampur" />
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {POPULAR.map((p) => <Chip key={p} label={p} onPress={() => pick(p)} />)}
              </View>
            </>
          ) : null}
        </>
      ) : restaurants.length === 0 && dishes.length === 0 ? (
        <EmptyState icon="search" title={`No results for "${q.trim()}"`} body="Try biryani, thali, momos or chhena poda." />
      ) : (
        <>
          {restaurants.length > 0 ? <SectionTitle title="Restaurants" /> : null}
          {restaurants.map((v) => (
            <Pressable
              key={v.restaurant.id}
              accessibilityRole="button"
              onPress={() => {
                addRecent(q);
                router.push(`/customer/restaurant/${v.restaurant.id}`);
              }}
              style={({ pressed }) => [styles.rest, { backgroundColor: t.c.card, opacity: pressed ? 0.8 : v.orderable ? 1 : 0.6 }]}
            >
              <View style={[styles.restArt, { backgroundColor: v.restaurant.tint }]}>
                <DishArt kind={v.restaurant.art} size={52} />
              </View>
              <View style={{ flex: 1 }}>
                <T w="bold" numberOfLines={1}>{v.restaurant.name}</T>
                <T v="small" dim numberOfLines={1}>{v.restaurant.cuisine}</T>
                <T v="small" faint>{v.distanceKm.toFixed(1)} km{v.statusText ? ` · ${v.statusText}` : ''}</T>
              </View>
              <RatingPill rating={v.restaurant.rating} />
            </Pressable>
          ))}
          {dishes.length > 0 ? <SectionTitle title="Dishes" /> : null}
          {dishes.map(({ dish, view }) => (
            <DishRow key={dish.id} dish={dish} orderable={!!view?.orderable} subtitle={`${view?.restaurant.name} · ${view?.distanceKm.toFixed(1)} km`} />
          ))}
        </>
      )}
    </Screen>
  );
}

function Highlight({ text, query }: { text: string; query: string }) {
  const t = useTheme();
  const i = text.toLowerCase().indexOf(query);
  if (i < 0 || !query) return <T style={{ flex: 1 }} numberOfLines={1}>{text}</T>;
  return (
    <T style={{ flex: 1 }} numberOfLines={1} dim>
      {text.slice(0, i)}
      <T w="bold" color={t.c.text}>{text.slice(i, i + query.length)}</T>
      {text.slice(i + query.length)}
    </T>
  );
}

const styles = StyleSheet.create({
  suggest: { borderRadius: 14, marginTop: 8, paddingHorizontal: 14 },
  sugRow: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48 },
  box: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 54, borderRadius: 14, borderWidth: 1.5, paddingLeft: 14 },
  input: { flex: 1, height: 54, fontSize: 16 },
  clear: { width: TOUCH, height: TOUCH, alignItems: 'center', justifyContent: 'center' },
  rest: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, borderRadius: 16, marginBottom: 10 },
  restArt: { width: 64, height: 64, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
});
