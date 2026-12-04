<script setup lang="ts">
/**
 * One screen: the terms on the left, the result on the right, the calendar under both. The language and the theme are the
 * kit's preferences (`createKitPrefs`), our texts follow its language.
 * Один экран: условия слева, результат справа, график под ними. Язык и тема это настройки набора, наши тексты идут за его языком.
 */
import { onBeforeUnmount, onMounted, ref, watch, watchEffect } from 'vue';
import { TaoHosts, TaoLanguageSwitch, TaoThemeToggle, createKitPrefs } from '@1337exp/taoui';
import { applyLocale, useI18n } from '@/i18n';
import DepositForm from '@/ui/DepositForm.vue';
import ResultCard from '@/ui/ResultCard.vue';
import ScheduleCard from '@/ui/ScheduleCard.vue';
import { money } from '@/app/format';
import { keepPresetLive, result } from '@/app/calc';
import { encode, forget, load, save } from '@/app/persist';
import { defaultGoal, defaultInput, goal, input } from '@/app/state';

const prefs = createKitPrefs({ key: 'fincalc' });
applyLocale(prefs.locale.value);
watch(prefs.locale, (code) => applyLocale(code));

// the link of the page first, else the last calculation, else the defaults / сначала ссылка, потом последний расчёт
const loaded = load(location.search);
if (loaded) {
    Object.assign(input, loaded.input);
    Object.assign(goal, loaded.goal);
}
keepPresetLive();

// every change goes to the address bar and to the browser; the defaults leave both clean
// каждое изменение уходит в адресную строку и в браузер; начальные значения оставляют обе чистыми
let saveTimer: ReturnType<typeof setTimeout> | undefined;
watch([input, goal], () => {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
        const query = encode(input, goal).toString();
        if (query === encode(defaultInput(), defaultGoal()).toString()) {
            forget();
            history.replaceState(history.state, '', location.pathname);
        } else {
            save(input, goal);
            history.replaceState(history.state, '', `${location.pathname}?${query}`);
        }
    }, 300);
}, { deep: true });

// On a phone the language shows only the globe, so the switches stay in one line with the title.
// На телефоне язык показывается одним глобусом, чтобы переключатели остались в одной строке с заголовком.
const narrow = ref(false);
let narrowQuery: MediaQueryList | null = null;
const syncNarrow = (): void => {
    narrow.value = !!narrowQuery?.matches;
};
onMounted(() => {
    narrowQuery = window.matchMedia('(max-width: 600px)');
    syncNarrow();
    narrowQuery.addEventListener('change', syncNarrow);
});
onBeforeUnmount(() => narrowQuery?.removeEventListener('change', syncNarrow));

const { t } = useI18n();
watchEffect(() => {
    document.title = t('app.title');
});

// On a phone the result is under the whole form: a bar at the bottom shows the sum while the card is out of sight.
// На телефоне результат под всей формой: полоса внизу показывает сумму, пока карточка не видна.
const resultCard = ref<{ $el: HTMLElement } | null>(null);
const resultHidden = ref(false);
let observer: IntersectionObserver | null = null;
onMounted(() => {
    const el = resultCard.value?.$el;
    if (!el) return;
    observer = new IntersectionObserver(([entry]) => {
        resultHidden.value = !!entry && !entry.isIntersecting;
    });
    observer.observe(el);
});
onBeforeUnmount(() => observer?.disconnect());
const showResult = (): void => resultCard.value?.$el.scrollIntoView({ behavior: 'smooth', block: 'start' });
</script>

<template>
    <div class="page">
        <header class="head">
            <div class="head__row">
                <h1 class="head__title">{{ t('app.title') }}</h1>
                <div class="head__tools">
                    <TaoLanguageSwitch v-model="prefs.locale.value" :languages="['ru', 'en']" :apply="false" :icon-only="narrow" />
                    <TaoThemeToggle v-model="prefs.mode.value" system :apply="false" />
                </div>
            </div>
            <p class="head__lead">{{ t('app.lead') }}</p>
        </header>

        <main class="main">
            <div class="main__top">
                <DepositForm />
                <ResultCard ref="resultCard" class="main__result" />
            </div>
            <ScheduleCard v-if="result" />
        </main>
        <button v-if="resultHidden && result" type="button" class="peek" @click="showResult">
            <span class="peek__label">{{ t('result.final') }}</span>
            <strong class="peek__value num">{{ money(result.final) }}</strong>
        </button>
        <TaoHosts />
    </div>
</template>

<style scoped>
.page {
    box-sizing: border-box;
    max-width: 1120px;
    margin: 0 auto;
    padding: var(--tao-space-6);
}

.head {
    margin-bottom: var(--tao-space-6);
}

/* the title and the switches share one line, centred on each other; the lead goes under both / заголовок и переключатели в одной строке, по центру друг друга; подпись под ними */
.head__row {
    display: flex;
    gap: var(--tao-space-3) var(--tao-space-5);
    align-items: center;
    justify-content: space-between;
}

.head__title {
    flex: 1 1 0;
    min-width: 0;
    margin: 0;
    color: var(--tao-color-text-strong);
    /* never wraps and never pushes the switches down: it gets smaller instead / не переносится и не гонит переключатели вниз: уменьшается */
    font-size: clamp(16px, 5.6vw, var(--tao-heading-3));
    line-height: var(--tao-line-height-heading);
    white-space: nowrap;
}

.head__lead {
    margin: var(--tao-space-2) 0 0;
    color: var(--tao-color-text-muted);
}

.head__tools {
    flex: none;
    display: flex;
    gap: var(--tao-space-2);
    align-items: center;
}

.main {
    display: grid;
    gap: var(--tao-space-5);
}

/* the result sticks only beside the form, never over the calendar / результат липнет только рядом с формой, не над графиком */
.main__top {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: var(--tao-space-5);
    align-items: start;
}

.main__result {
    position: sticky;
    top: var(--tao-space-5);
}

@media (max-width: 820px) {
    .page {
        padding: var(--tao-space-4);
    }

    .main__top {
        grid-template-columns: minmax(0, 1fr);
    }

    .main__result {
        position: static;
        scroll-margin-top: var(--tao-space-4);
    }
}

.peek {
    display: none;
}

@media (max-width: 820px) {
    .peek {
        position: fixed;
        inset: auto var(--tao-space-3) calc(var(--tao-space-3) + env(safe-area-inset-bottom)) var(--tao-space-3);
        z-index: 10;
        display: flex;
        gap: var(--tao-space-3);
        align-items: baseline;
        justify-content: space-between;
        padding: var(--tao-space-3) var(--tao-space-4);
        border: 1px solid var(--tao-color-border);
        border-radius: var(--tao-radius-panel);
        background: var(--tao-color-surface-raised);
        box-shadow: var(--tao-shadow-lg, 0 8px 24px rgb(0 0 0 / 0.3));
        color: var(--tao-color-text);
        font: inherit;
        cursor: pointer;
    }

    .peek__label {
        color: var(--tao-color-text-muted);
    }

    .peek__value {
        color: var(--tao-color-text-strong);
        font-size: 20px;
    }

    .page {
        padding-bottom: 88px;
    }
}

@media (max-width: 600px) {
    .page {
        padding-inline: var(--tao-space-3);
    }

    .head__row {
        gap: var(--tao-space-3);
    }
}
</style>
