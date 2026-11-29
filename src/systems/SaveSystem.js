/**
 * localStorage 기반 세이브 시스템
 * - 재화(itemCount), 인벤토리(inventory), 수집 완료 아이템 ID(collectedItems) 관리
 * - 기존 'itemCount' 키와의 하위 호환성을 유지합니다.
 */

const SAVE_KEY = 'interactive_portfolio_save_v1';
const LEGACY_COUNT_KEY = 'itemCount';

const DEFAULT_DATA = {
    itemCount: 0,
    inventory: {}, // { [itemId]: quantity }
    collectedItems: [], // ['item_0', 'item_1', ...]
};

export const SaveSystem = {
    load() {
        try {
            const raw = localStorage.getItem(SAVE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                return {
                    itemCount: Number(parsed.itemCount) || 0,
                    inventory: parsed.inventory && typeof parsed.inventory === 'object' ? parsed.inventory : {},
                    collectedItems: Array.isArray(parsed.collectedItems) ? parsed.collectedItems : [],
                };
            }

            // 기존 프로토타입에서 저장된 itemCount가 있으면 마이그레이션
            const legacyCount = parseInt(localStorage.getItem(LEGACY_COUNT_KEY), 10);
            if (!Number.isNaN(legacyCount) && legacyCount > 0) {
                const migrated = { ...DEFAULT_DATA, itemCount: legacyCount };
                this.save(migrated);
                return migrated;
            }
        } catch (err) {
            console.warn('[SaveSystem] 데이터 불러오기 실패, 기본값 사용:', err);
        }

        return {
            itemCount: 0,
            inventory: {},
            collectedItems: [],
        };
    },

    save(data) {
        try {
            const normalized = {
                itemCount: Number(data.itemCount) || 0,
                inventory: data.inventory || {},
                collectedItems: data.collectedItems || [],
            };
            localStorage.setItem(SAVE_KEY, JSON.stringify(normalized));
            localStorage.setItem(LEGACY_COUNT_KEY, String(normalized.itemCount));
        } catch (err) {
            console.warn('[SaveSystem] 데이터 저장 실패:', err);
        }
    },

    getItemCount() {
        return this.load().itemCount;
    },

    setItemCount(count) {
        const data = this.load();
        data.itemCount = Math.max(0, Number(count) || 0);
        this.save(data);
        return data.itemCount;
    },

    addItemCount(delta) {
        const data = this.load();
        data.itemCount = Math.max(0, data.itemCount + delta);
        this.save(data);
        return data.itemCount;
    },

    getInventory() {
        return this.load().inventory;
    },

    addInventoryItem(itemId, qty = 1) {
        const data = this.load();
        data.inventory[itemId] = (data.inventory[itemId] || 0) + qty;
        this.save(data);
        return data.inventory;
    },

    removeInventoryItem(itemId, qty = 1) {
        const data = this.load();
        const current = data.inventory[itemId] || 0;
        if (current <= qty) {
            delete data.inventory[itemId];
        } else {
            data.inventory[itemId] = current - qty;
        }
        this.save(data);
        return data.inventory;
    },

    markItemCollected(itemKey) {
        const data = this.load();
        if (!data.collectedItems.includes(itemKey)) {
            data.collectedItems.push(itemKey);
            this.save(data);
        }
    },

    isItemCollected(itemKey) {
        return this.load().collectedItems.includes(itemKey);
    },

    reset() {
        localStorage.removeItem(SAVE_KEY);
        localStorage.removeItem(LEGACY_COUNT_KEY);
    },
};
