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
            <div class="head__text">
                <h1 class="head__title">{{ t('app.title') }}</h1>
                <p class="head__lead">{{ t('app.lead') }}</p>
            </div>
            <div class="head__tools">
                <TaoLanguageSwitch v-model="prefs.locale.value" :languages="['ru', 'en']" :apply="false" />
                <TaoThemeToggle v-model="prefs.mode.value" system :apply="false" />
            </div>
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
    display: flex;
    flex-wrap: wrap;
    gap: var(--tao-space-3) var(--tao-space-5);
    align-items: flex-start;
    justify-content: space-between;
    margin-bottom: var(--tao-space-6);
}

.head__title {
    margin: 0;
    color: var(--tao-color-text-strong);
    font-size: var(--tao-heading-3);
    line-height: var(--tao-line-height-heading);
}

.head__lead {
    margin: var(--tao-space-2) 0 0;
    color: var(--tao-color-text-muted);
}

.head__tools {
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
}
</style>
