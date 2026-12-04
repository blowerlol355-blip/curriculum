<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Link from "../../../components/Link.vue";
import ArrowRight from "../../../components/icons/ArrowRight.vue";
import ArrowRightLong from "../../../components/icons/ArrowRightLong.vue";
import Github from "../../../components/icons/Github.vue";
import Plus from "../../../components/icons/Plus.vue";
import { projectModules } from "../../../content/projects";
import { social } from "../../../content/social";
import { tagLabels, type TagVariant } from "../../../components/tagVariants";
import { locale } from "../../../i18n/store";
import { t } from "../../../i18n/utils/translate";

import type { ProjectContent, ProjectPreview } from "../../../content/types";
import type { Locale } from "../../../i18n/types";

const props = withDefaults(
  defineProps<{
    items: ProjectPreview[];
    mode?: "services" | "projects";
    showStartProject?: boolean;
  }>(),
  {
    mode: "services",
    showStartProject: false,
  },
);

const autoplaySeconds = computed(() => (props.mode === "projects" ? 6.4 : 5.5));

const activeIndex = ref(0);
const isPaused = ref(false);
const isInView = ref(true);
const progress = ref(0);

const rootRef = ref<HTMLElement | null>(null);
const trackRef = ref<HTMLElement | null>(null);
const scanlineRef = ref<HTMLElement | null>(null);
const imageRefs = ref<(HTMLImageElement | null)[]>([]);
const copyRefs = ref<(HTMLElement | null)[]>([]);

let touchStartX = 0;
let touchStartY = 0;
let scrollTriggerInstance: ScrollTrigger | null = null;

interface EnrichedServiceItem {
  preview: ProjectPreview;
  detailDescription: string;
  tags: TagVariant[];
  liveUrl: string | null;
  sourceUrl: string | null;
  indexLabel: string;
}

const enrichedItems = computed<EnrichedServiceItem[]>(() => {
  const currentLocale = (locale.value ?? "en") as Locale;
  const modulesForLocale = projectModules[currentLocale] ?? projectModules.en;

  return props.items.map((preview, idx) => {
    const mod = modulesForLocale?.[preview.slug]?.default as ProjectContent | undefined;
    const rawLive = mod?.live?.trim();
    const rawSource = mod?.source?.trim();
    return {
      preview,
      detailDescription: mod?.description ?? preview.description,
      tags: mod?.tags ? [...mod.tags] : [],
      liveUrl: rawLive && rawLive !== "#" ? rawLive : null,
      sourceUrl: rawSource && rawSource !== "#" ? rawSource : null,
      indexLabel: String(idx + 1).padStart(2, "0"),
    };
  });
});

const activeItem = computed(() => enrichedItems.value[activeIndex.value] ?? enrichedItems.value[0]);

const setImageRef = (el: unknown, index: number) => {
  imageRefs.value[index] = el instanceof HTMLImageElement ? el : null;
};

const setCopyRef = (el: unknown, index: number) => {
  copyRefs.value[index] = el instanceof HTMLElement ? el : null;
};

const animateToSlide = (targetIndex: number, direction: 1 | -1) => {
  const count = enrichedItems.value.length;
  if (count === 0) return;

  const normalized = ((targetIndex % count) + count) % count;
  if (normalized === activeIndex.value) return;

  activeIndex.value = normalized;
  progress.value = 0;

  if (trackRef.value) {
    gsap.to(trackRef.value, {
      xPercent: -normalized * 100,
      duration: 0.78,
      ease: "expo.out",
      overwrite: "auto",
    });
  }

  // Subtle laser scan sweep on the terminal viewport
  if (scanlineRef.value) {
    gsap.fromTo(
      scanlineRef.value,
      { top: "-12%", opacity: 0.9 },
      { top: "108%", opacity: 0, duration: 0.65, ease: "power2.out", overwrite: "auto" },
    );
  }

  // Fluid parallax zoom on the incoming slide image
  const img = imageRefs.value[normalized];
  if (img) {
    gsap.fromTo(
      img,
      { scale: 1.09, xPercent: direction * 6, filter: "brightness(1.25) contrast(1.12)" },
      {
        scale: 1,
        xPercent: 0,
        filter: "brightness(1) contrast(1)",
        duration: 0.85,
        ease: "expo.out",
        overwrite: "auto",
      },
    );
  }

  // Staggered entrance on the incoming text & tag elements
  const copyEl = copyRefs.value[normalized];
  if (copyEl) {
    const animatedChildren = copyEl.querySelectorAll("[data-slide-stagger]");
    if (animatedChildren.length > 0) {
      gsap.fromTo(
        animatedChildren,
        { y: 16, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.52,
          stagger: 0.055,
          ease: "power3.out",
          overwrite: "auto",
        },
      );
    }
  }
};

const goNext = () => {
  animateToSlide(activeIndex.value + 1, 1);
};

const goPrev = () => {
  animateToSlide(activeIndex.value - 1, -1);
};

const goTo = (index: number) => {
  if (index === activeIndex.value) return;
  animateToSlide(index, index > activeIndex.value ? 1 : -1);
};

const handleKeydown = (e: KeyboardEvent) => {
  if (e.key === "ArrowRight") {
    e.preventDefault();
    goNext();
  } else if (e.key === "ArrowLeft") {
    e.preventDefault();
    goPrev();
  }
};

const handleTouchStart = (e: TouchEvent) => {
  const touch = e.touches[0];
  if (!touch) return;
  touchStartX = touch.clientX;
  touchStartY = touch.clientY;
  isPaused.value = true;
};

const handleTouchEnd = (e: TouchEvent) => {
  isPaused.value = false;
  const touch = e.changedTouches[0];
  if (!touch) return;
  const dx = touch.clientX - touchStartX;
  const dy = touch.clientY - touchStartY;

  if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy)) {
    if (dx < 0) {
      goNext();
    } else {
      goPrev();
    }
  }
};

const tick = (_time: number, deltaTime: number) => {
  if (isPaused.value || !isInView.value || enrichedItems.value.length <= 1) return;

  const deltaSeconds = Math.min(deltaTime / 1000, 0.1);
  progress.value += deltaSeconds / autoplaySeconds.value;

  if (progress.value >= 1) {
    progress.value = 0;
    goNext();
  }
};

watch(
  () => props.items.length,
  async () => {
    if (activeIndex.value >= props.items.length) {
      activeIndex.value = 0;
    }
    await nextTick();
    if (trackRef.value) {
      gsap.set(trackRef.value, { xPercent: -activeIndex.value * 100 });
    }
  },
);

onMounted(() => {
  if (trackRef.value) {
    gsap.set(trackRef.value, { xPercent: 0 });
  }

  if (rootRef.value) {
    scrollTriggerInstance = ScrollTrigger.create({
      trigger: rootRef.value,
      start: "top bottom",
      end: "bottom top",
      onToggle: (self) => {
        isInView.value = self.isActive;
      },
    });

    gsap.fromTo(
      rootRef.value,
      { y: 28, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: 0.65,
        ease: "power3.out",
        scrollTrigger: {
          trigger: rootRef.value,
          start: "top 88%",
        },
      },
    );
  }

  gsap.ticker.add(tick);
});

onBeforeUnmount(() => {
  gsap.ticker.remove(tick);
  scrollTriggerInstance?.kill();
  scrollTriggerInstance = null;
});
</script>

<template>
  <section
    ref="rootRef"
    class="hacker-carousel"
    tabindex="0"
    aria-roledescription="carousel"
    @mouseenter="isPaused = true"
    @mouseleave="isPaused = false"
    @focusin="isPaused = true"
    @focusout="isPaused = false"
    @keydown="handleKeydown"
    @touchstart.passive="handleTouchStart"
    @touchend.passive="handleTouchEnd"
  >
    <!-- Decorative cyber corner brackets -->
    <span class="hacker-carousel-corner hacker-carousel-corner-tl" aria-hidden="true"></span>
    <span class="hacker-carousel-corner hacker-carousel-corner-tr" aria-hidden="true"></span>
    <span class="hacker-carousel-corner hacker-carousel-corner-bl" aria-hidden="true"></span>
    <span class="hacker-carousel-corner hacker-carousel-corner-br" aria-hidden="true"></span>

    <!-- Terminal top status bar -->
    <div class="hacker-carousel-topbar">
      <div class="hacker-carousel-topbar-left">
        <span class="hacker-carousel-led" aria-hidden="true"></span>
        <span class="hacker-carousel-prompt" v-if="activeItem">
          blower@dev:~/{{ props.mode === "projects" ? `projects/${activeItem.preview.slug}/deploy.sh` : `services/${activeItem.preview.slug}.sh` }}<span class="hacker-carousel-caret">_</span>
        </span>
      </div>
      <div class="hacker-carousel-topbar-right" v-if="activeItem">
        <span class="hacker-carousel-status">{{ props.mode === "projects" ? "BUILD::DEPLOYED" : "SYS::ONLINE" }}</span>
        <span class="hacker-carousel-counter">
          [{{ activeItem.indexLabel }} / {{ String(enrichedItems.length).padStart(2, "0") }}]
        </span>
      </div>
    </div>

    <!-- Quick module selector tabs -->
    <div class="hacker-carousel-tabs" role="tablist">
      <button
        v-for="(item, idx) in enrichedItems"
        :key="item.preview.slug"
        type="button"
        role="tab"
        :aria-selected="idx === activeIndex"
        :class="['hacker-carousel-tab', 'children-unclickable', { 'is-active': idx === activeIndex }]"
        data-cursor="circle-white"
        data-sound="click"
        data-hoversound="hover"
        @click="goTo(idx)"
      >
        <span class="hacker-carousel-tab-index">{{ item.indexLabel }}</span>
        <span class="hacker-carousel-tab-label">{{ item.preview.title }}</span>
      </button>
    </div>

    <!-- Fluid sliding viewport -->
    <div class="hacker-carousel-viewport">
      <div ref="scanlineRef" class="hacker-carousel-scanline" aria-hidden="true"></div>

      <div ref="trackRef" class="hacker-carousel-track">
        <article
          v-for="(item, idx) in enrichedItems"
          :key="item.preview.slug"
          class="hacker-carousel-slide"
          :aria-hidden="idx !== activeIndex"
        >
          <!-- Visual preview frame -->
          <Link
            :to="`/project/${item.preview.slug}`"
            :aria-label="t('switch-to-project', { project: item.preview.title })"
            :tabindex="idx === activeIndex ? 0 : -1"
            class="hacker-carousel-media children-unclickable"
            data-cursor="arrow"
            data-sound="click"
            data-hoversound="hover"
          >
            <div class="hacker-carousel-media-inner">
              <img
                :ref="(el) => setImageRef(el, idx)"
                :src="item.preview.thumbnail"
                :alt="item.preview.title"
                class="hacker-carousel-image"
                loading="lazy"
              />
              <div class="hacker-carousel-media-grid" aria-hidden="true"></div>
              <div class="hacker-carousel-media-badge">
                <span>&gt; {{ props.mode === "projects" ? "PROJECT" : "MODULE" }}_{{ item.indexLabel }}</span>
              </div>
            </div>
          </Link>

          <!-- Terminal copy & tags panel -->
          <div :ref="(el) => setCopyRef(el, idx)" class="hacker-carousel-body">
            <div class="hacker-carousel-meta" data-slide-stagger>
              <span class="hacker-carousel-meta-tag">{{ props.mode === "projects" ? "// PROD_REPOSITORY" : "// EXEC_SERVICE" }}</span>
              <span class="hacker-carousel-meta-line"></span>
              <span class="hacker-carousel-meta-id">#{{ item.indexLabel }}</span>
            </div>

            <h4 class="hacker-carousel-title" data-slide-stagger>
              {{ item.preview.title }}
            </h4>

            <p class="hacker-carousel-description" data-slide-stagger>
              {{ item.detailDescription }}
            </p>

            <div v-if="item.tags.length > 0" class="hacker-carousel-tags" data-slide-stagger>
              <span v-for="tag in item.tags" :key="tag" class="hacker-carousel-chip">
                {{ tagLabels[tag] ?? tag }}
              </span>
            </div>

            <div class="hacker-carousel-cta-row" data-slide-stagger>
              <Link
                :to="`/project/${item.preview.slug}`"
                :tabindex="idx === activeIndex ? 0 : -1"
                class="hacker-carousel-cta children-unclickable"
                data-cursor="arrow"
                data-sound="click"
                data-hoversound="hover"
              >
                <span>{{ t("view-project") }}</span>
                <ArrowRightLong class="hacker-carousel-cta-icon" />
              </Link>

              <Link
                v-if="item.liveUrl"
                external
                :href="item.liveUrl"
                :tabindex="idx === activeIndex ? 0 : -1"
                class="hacker-carousel-cta-secondary children-unclickable"
                data-cursor="arrow-external"
                data-sound="click"
                data-hoversound="hover"
              >
                <span>{{ t("live-view") }}</span>
                <ArrowRightLong class="hacker-carousel-cta-external-icon" />
              </Link>

              <Link
                v-if="item.sourceUrl"
                external
                :href="item.sourceUrl"
                :tabindex="idx === activeIndex ? 0 : -1"
                class="hacker-carousel-cta-secondary children-unclickable"
                data-cursor="arrow-external"
                data-sound="click"
                data-hoversound="hover"
              >
                <Github class="hacker-carousel-cta-github-icon" />
                <span>{{ t("source-code") }}</span>
              </Link>
            </div>
          </div>
        </article>
      </div>
    </div>

    <!-- Bottom controls & live autoplay progress -->
    <div class="hacker-carousel-footer">
      <div class="hacker-carousel-segments">
        <button
          v-for="(item, idx) in enrichedItems"
          :key="`seg-${item.preview.slug}`"
          type="button"
          :aria-label="item.preview.title"
          :class="['hacker-carousel-segment', 'children-unclickable', { 'is-active': idx === activeIndex }]"
          data-cursor="circle-white"
          data-sound="click"
          @click="goTo(idx)"
        >
          <span
            class="hacker-carousel-segment-fill"
            :style="{
              transform:
                idx < activeIndex
                  ? 'scaleX(1)'
                  : idx === activeIndex
                    ? `scaleX(${progress})`
                    : 'scaleX(0)',
            }"
          ></span>
        </button>
      </div>

      <div class="hacker-carousel-nav">
        <button
          type="button"
          class="hacker-carousel-arrow children-unclickable"
          aria-label="Anterior"
          data-cursor="circle-white"
          data-sound="click"
          data-hoversound="hover"
          @click="goPrev"
        >
          <ArrowRight class="hacker-carousel-arrow-icon is-prev" />
        </button>
        <button
          type="button"
          class="hacker-carousel-arrow children-unclickable"
          aria-label="Siguiente"
          data-cursor="circle-white"
          data-sound="click"
          data-hoversound="hover"
          @click="goNext"
        >
          <ArrowRight class="hacker-carousel-arrow-icon" />
        </button>
      </div>
    </div>

    <!-- Optional "Start a new project" hacker command bar -->
    <Link
      v-if="props.showStartProject"
      external
      :href="social[0].url"
      class="hacker-carousel-newproject children-unclickable"
      data-cursor="arrow-external"
      data-sound="click"
      data-hoversound="hover"
    >
      <div class="hacker-carousel-newproject-left">
        <span class="hacker-carousel-newproject-icon-wrap">
          <Plus class="hacker-carousel-newproject-plus" />
        </span>
        <div class="hacker-carousel-newproject-copy">
          <span class="hacker-carousel-newproject-cmd">&gt; ./init-new-project.sh</span>
          <span class="hacker-carousel-newproject-title">{{ t("start-a-new-project") }}</span>
        </div>
      </div>
      <ArrowRightLong class="hacker-carousel-newproject-arrow" />
    </Link>
  </section>
</template>

<style scoped lang="scss">
.hacker-carousel {
  --hc-bg-deep: #040805;
  --hc-bg-panel: #08110b;
  --hc-bg-elevated: #0c1910;
  --hc-neon: #00ff44;
  --hc-neon-bright: #55ff77;
  --hc-neon-dim: rgba(0, 255, 68, 0.22);
  --hc-neon-border: rgba(0, 255, 68, 0.36);
  --hc-text-main: #ecfff0;
  --hc-text-muted: #9ab8a1;

  grid-column: 1 / span 12;
  position: relative;
  width: 100%;
  border-radius: var(--radius-xl);
  background:
    radial-gradient(circle at 14% 18%, rgba(0, 255, 68, 0.09) 0%, transparent 48%),
    radial-gradient(circle at 88% 85%, rgba(0, 255, 68, 0.07) 0%, transparent 45%),
    linear-gradient(160deg, var(--hc-bg-deep) 0%, var(--hc-bg-panel) 55%, #050a06 100%);
  border: 1px solid var(--hc-neon-border);
  box-shadow:
    0 20px 50px rgba(0, 0, 0, 0.55),
    0 0 32px rgba(0, 255, 68, 0.08),
    inset 0 1px 0 rgba(0, 255, 68, 0.15);
  overflow: hidden;
  outline: none;
  z-index: var(--z-index-layout);

  @include mixins.mq("lg") {
    grid-column: 3 / span 8;
  }

  &::before {
    content: "";
    position: absolute;
    inset: 0;
    background-image: repeating-linear-gradient(
      to bottom,
      rgba(0, 255, 68, 0.025) 0px,
      rgba(0, 255, 68, 0.025) 1px,
      transparent 1px,
      transparent 4px
    );
    pointer-events: none;
    z-index: 1;
  }

  &:focus-visible {
    border-color: var(--hc-neon);
    box-shadow:
      0 20px 50px rgba(0, 0, 0, 0.6),
      0 0 0 2px rgba(0, 255, 68, 0.45);
  }

  &-corner {
    position: absolute;
    width: 14px;
    height: 14px;
    border-color: var(--hc-neon);
    pointer-events: none;
    z-index: 4;
    opacity: 0.85;

    &-tl {
      top: 8px;
      left: 8px;
      border-top: 2px solid var(--hc-neon);
      border-left: 2px solid var(--hc-neon);
    }

    &-tr {
      top: 8px;
      right: 8px;
      border-top: 2px solid var(--hc-neon);
      border-right: 2px solid var(--hc-neon);
    }

    &-bl {
      bottom: 8px;
      left: 8px;
      border-bottom: 2px solid var(--hc-neon);
      border-left: 2px solid var(--hc-neon);
    }

    &-br {
      bottom: 8px;
      right: 8px;
      border-bottom: 2px solid var(--hc-neon);
      border-right: 2px solid var(--hc-neon);
    }
  }

  &-topbar {
    position: relative;
    z-index: 2;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-sm);
    padding: 12px var(--space-md);
    background: rgba(2, 6, 3, 0.82);
    border-bottom: 1px solid rgba(0, 255, 68, 0.2);
    font-family: "ProFontWindows", monospace;
    font-size: var(--font-size-xs);
    color: var(--color-text-cyan-400);

    @include mixins.mq("md") {
      padding: 14px var(--space-lg);
      font-size: var(--font-size-sm);
    }

    &-left {
      display: flex;
      align-items: center;
      gap: 10px;
      min-width: 0;
    }

    &-right {
      display: flex;
      align-items: center;
      gap: var(--space-sm);
      flex-shrink: 0;
    }
  }

  &-led {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background-color: var(--hc-neon);
    box-shadow: 0 0 10px var(--hc-neon);
    flex-shrink: 0;
    animation: hc-pulse 1.8s ease-in-out infinite;
  }

  &-prompt {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    color: var(--hc-neon);
    letter-spacing: 0.04em;
  }

  &-caret {
    display: inline-block;
    margin-left: 2px;
    animation: hc-blink 1s steps(2, start) infinite;
  }

  &-status {
    display: none;
    padding: 2px 8px;
    border-radius: 4px;
    border: 1px solid rgba(0, 255, 68, 0.35);
    background: rgba(0, 255, 68, 0.08);
    color: var(--hc-neon);
    font-size: 11px;
    letter-spacing: 0.08em;

    @include mixins.mq("sm") {
      display: inline-block;
    }
  }

  &-counter {
    color: var(--hc-text-main);
    font-weight: 700;
    letter-spacing: 0.06em;
  }

  &-tabs {
    position: relative;
    z-index: 2;
    display: flex;
    gap: 8px;
    padding: 12px var(--space-md) 4px;
    overflow-x: auto;
    scrollbar-width: none;

    &::-webkit-scrollbar {
      display: none;
    }

    @include mixins.mq("md") {
      padding: 16px var(--space-lg) 4px;
      gap: 10px;
      flex-wrap: wrap;
    }
  }

  &-tab {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 7px 13px;
    border-radius: var(--radius-sm);
    border: 1px solid rgba(0, 255, 68, 0.18);
    background: rgba(6, 14, 9, 0.8);
    color: var(--hc-text-muted);
    font-family: "ProFontWindows", monospace;
    font-size: var(--font-size-xs);
    white-space: nowrap;
    cursor: pointer;
    transition:
      border-color 0.25s ease,
      background-color 0.25s ease,
      color 0.25s ease,
      box-shadow 0.25s ease,
      transform 0.2s ease;

    &-index {
      color: rgba(0, 255, 68, 0.65);
      font-weight: 700;
    }

    @include mixins.hover {
      &:hover {
        border-color: rgba(0, 255, 68, 0.55);
        color: var(--hc-text-main);
        transform: translateY(-1px);
      }
    }

    &.is-active {
      border-color: var(--hc-neon);
      background: rgba(0, 255, 68, 0.13);
      color: var(--hc-text-main);
      box-shadow:
        0 0 16px rgba(0, 255, 68, 0.18),
        inset 0 0 10px rgba(0, 255, 68, 0.08);

      .hacker-carousel-tab-index {
        color: var(--hc-neon);
      }
    }
  }

  &-viewport {
    position: relative;
    z-index: 2;
    width: 100%;
    overflow: hidden;
  }

  &-scanline {
    position: absolute;
    left: 0;
    top: -12%;
    width: 100%;
    height: 28px;
    background: linear-gradient(
      to bottom,
      transparent 0%,
      rgba(0, 255, 68, 0.22) 50%,
      rgba(0, 255, 68, 0.65) 54%,
      transparent 100%
    );
    pointer-events: none;
    opacity: 0;
    z-index: 5;
  }

  &-track {
    display: flex;
    width: 100%;
    will-change: transform;
  }

  &-slide {
    flex: 0 0 100%;
    min-width: 100%;
    display: grid;
    grid-template-columns: 1fr;
    gap: var(--space-md);
    padding: var(--space-md);
    align-items: center;

    @include mixins.mq("md") {
      grid-template-columns: 1.12fr 0.88fr;
      gap: var(--space-xl);
      padding: var(--space-lg);
    }

    @include mixins.mq("xl") {
      gap: var(--space-xxl);
      padding: var(--space-xl);
    }
  }

  &-media {
    display: block;
    position: relative;
    width: 100%;
    border-radius: var(--radius-lg);
    overflow: hidden;
    border: 1px solid rgba(0, 255, 68, 0.32);
    background-color: #030604;
    box-shadow: 0 12px 32px rgba(0, 0, 0, 0.5);
    transition:
      border-color 0.25s ease,
      box-shadow 0.25s ease;

    &-inner {
      position: relative;
      width: 100%;
      aspect-ratio: 16 / 10;
      overflow: hidden;
    }

    &-grid {
      position: absolute;
      inset: 0;
      background:
        linear-gradient(to top, rgba(3, 8, 5, 0.72) 0%, rgba(3, 8, 5, 0.1) 42%, transparent 100%),
        radial-gradient(circle at center, transparent 58%, rgba(0, 20, 6, 0.45) 100%);
      pointer-events: none;
    }

    &-badge {
      position: absolute;
      bottom: 12px;
      left: 12px;
      padding: 4px 10px;
      border-radius: 6px;
      background: rgba(4, 10, 6, 0.86);
      border: 1px solid rgba(0, 255, 68, 0.45);
      color: var(--hc-neon);
      font-family: "ProFontWindows", monospace;
      font-size: var(--font-size-xs);
      letter-spacing: 0.06em;
      backdrop-filter: blur(6px);
    }

    @include mixins.hover {
      &:hover {
        border-color: var(--hc-neon);
        box-shadow:
          0 14px 36px rgba(0, 0, 0, 0.65),
          0 0 24px rgba(0, 255, 68, 0.2);

        .hacker-carousel-image {
          transform: scale(1.035);
        }
      }
    }
  }

  &-image {
    width: 100%;
    height: 100%;
    object-fit: cover;
    transition: transform 0.45s var(--ease-smooth);
    will-change: transform;
  }

  &-body {
    display: flex;
    flex-direction: column;
    gap: var(--space-sm);

    @include mixins.mq("md") {
      gap: var(--space-md);
    }
  }

  &-meta {
    display: flex;
    align-items: center;
    gap: 10px;
    font-family: "ProFontWindows", monospace;
    font-size: var(--font-size-xs);
    color: var(--hc-neon);
    letter-spacing: 0.08em;

    &-line {
      flex: 1;
      height: 1px;
      background: linear-gradient(to right, rgba(0, 255, 68, 0.45), rgba(0, 255, 68, 0.05));
    }

    &-id {
      color: var(--color-text-cyan-400);
    }
  }

  &-title {
    font-size: var(--font-size-title-sm);
    font-weight: 900;
    line-height: var(--line-height-title);
    color: var(--hc-text-main);
    letter-spacing: 0.01em;

    @include mixins.mq("xl") {
      font-size: 34px;
    }
  }

  &-description {
    font-size: var(--font-size-sm);
    line-height: 1.5;
    color: var(--hc-text-muted);
    display: -webkit-box;
    -webkit-line-clamp: 4;
    -webkit-box-orient: vertical;
    overflow: hidden;

    @include mixins.mq("md") {
      font-size: var(--font-size-md);
    }
  }

  &-tags {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    padding-top: 2px;
  }

  &-chip {
    padding: 4px 10px;
    border-radius: 6px;
    border: 1px solid rgba(0, 255, 68, 0.3);
    background: rgba(0, 255, 68, 0.07);
    color: var(--color-text-cyan-400);
    font-family: "ProFontWindows", monospace;
    font-size: var(--font-size-xs);
    letter-spacing: 0.03em;
  }

  &-cta-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px;
    padding-top: var(--space-xs);
  }

  &-cta {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    padding: 11px 20px;
    border-radius: var(--radius-md);
    border: 1px solid var(--hc-neon);
    background: rgba(0, 255, 68, 0.12);
    color: var(--hc-neon);
    font-weight: 800;
    font-size: var(--font-size-sm);
    letter-spacing: 0.03em;
    transition:
      background-color 0.22s ease,
      color 0.22s ease,
      box-shadow 0.22s ease,
      transform 0.22s ease;

    &-icon {
      width: 18px;
      --icon-color: currentColor;
      transition: transform 0.22s ease;
    }

    &-external-icon {
      width: 15px;
      --icon-color: currentColor;
      transform: rotate(-45deg);
      transition: transform 0.22s ease;
    }

    &-github-icon {
      width: 16px;
      --icon-color: currentColor;
    }

    @include mixins.hover {
      &:hover {
        background: var(--hc-neon);
        color: #041006;
        box-shadow: 0 0 22px rgba(0, 255, 68, 0.45);
        transform: translateY(-1px);

        .hacker-carousel-cta-icon {
          transform: translateX(4px);
        }
      }
    }
  }

  &-cta-secondary {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 10px 15px;
    border-radius: var(--radius-md);
    border: 1px solid rgba(0, 255, 68, 0.32);
    background: rgba(6, 14, 9, 0.85);
    color: var(--hc-text-main);
    font-weight: 700;
    font-size: var(--font-size-sm);
    transition:
      border-color 0.22s ease,
      color 0.22s ease,
      background-color 0.22s ease,
      transform 0.22s ease;

    @include mixins.hover {
      &:hover {
        border-color: var(--hc-neon);
        color: var(--hc-neon);
        background: rgba(0, 255, 68, 0.08);
        transform: translateY(-1px);

        .hacker-carousel-cta-external-icon {
          transform: rotate(-45deg) translate(2px, -2px);
        }
      }
    }
  }

  &-newproject {
    position: relative;
    z-index: 2;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-md);
    padding: 14px var(--space-md);
    border-top: 1px dashed rgba(0, 255, 68, 0.28);
    background: rgba(0, 255, 68, 0.04);
    transition:
      background-color 0.22s ease,
      border-color 0.22s ease;

    @include mixins.mq("md") {
      padding: 16px var(--space-lg);
    }

    &-left {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    &-icon-wrap {
      width: 34px;
      height: 34px;
      border-radius: 8px;
      border: 1px solid rgba(0, 255, 68, 0.45);
      background: rgba(0, 255, 68, 0.1);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      color: var(--hc-neon);
      --icon-color: var(--hc-neon);
      --stroke-width: 3px;
      transition:
        background-color 0.22s ease,
        color 0.22s ease;
    }

    &-plus {
      width: 15px;
    }

    &-copy {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    &-cmd {
      font-family: "ProFontWindows", monospace;
      font-size: 11px;
      color: var(--hc-neon);
      letter-spacing: 0.06em;
    }

    &-title {
      font-weight: 800;
      font-size: var(--font-size-md);
      color: var(--hc-text-main);
    }

    &-arrow {
      width: 20px;
      color: var(--hc-neon);
      --icon-color: var(--hc-neon);
      transform: rotate(-45deg);
      transition: transform 0.22s ease;
    }

    @include mixins.hover {
      &:hover {
        background: rgba(0, 255, 68, 0.1);
        border-top-color: var(--hc-neon);

        .hacker-carousel-newproject-icon-wrap {
          background: var(--hc-neon);
          color: #041006;
          --icon-color: #041006;
        }

        .hacker-carousel-newproject-arrow {
          transform: rotate(-45deg) translate(3px, -3px);
        }
      }
    }
  }

  &-footer {
    position: relative;
    z-index: 2;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-md);
    padding: 12px var(--space-md) 16px;
    border-top: 1px solid rgba(0, 255, 68, 0.16);
    background: rgba(3, 7, 4, 0.65);

    @include mixins.mq("md") {
      padding: 14px var(--space-lg) 18px;
    }
  }

  &-segments {
    display: flex;
    align-items: center;
    gap: 8px;
    flex: 1;
    max-width: 320px;
  }

  &-segment {
    position: relative;
    flex: 1;
    height: 5px;
    border-radius: 999px;
    background: rgba(0, 255, 68, 0.16);
    overflow: hidden;
    cursor: pointer;
    border: none;
    padding: 0;
    transition: height 0.2s ease;

    &.is-active {
      height: 6px;
      background: rgba(0, 255, 68, 0.22);
    }

    &-fill {
      display: block;
      width: 100%;
      height: 100%;
      background: var(--hc-neon);
      box-shadow: 0 0 10px var(--hc-neon);
      transform-origin: left center;
      will-change: transform;
    }
  }

  &-nav {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  &-arrow {
    width: 40px;
    height: 40px;
    border-radius: 50%;
    border: 1px solid rgba(0, 255, 68, 0.4);
    background: rgba(6, 16, 9, 0.9);
    color: var(--hc-neon);
    --icon-color: var(--hc-neon);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition:
      background-color 0.2s ease,
      border-color 0.2s ease,
      box-shadow 0.2s ease,
      transform 0.2s ease;

    &-icon {
      width: 16px;

      &.is-prev {
        transform: rotate(180deg);
      }
    }

    @include mixins.hover {
      &:hover {
        background: var(--hc-neon);
        border-color: var(--hc-neon);
        color: #041006;
        --icon-color: #041006;
        box-shadow: 0 0 18px rgba(0, 255, 68, 0.45);
        transform: scale(1.05);
      }
    }
  }
}

@keyframes hc-pulse {
  0%,
  100% {
    opacity: 1;
    transform: scale(1);
  }
  50% {
    opacity: 0.45;
    transform: scale(0.88);
  }
}

@keyframes hc-blink {
  0%,
  49% {
    opacity: 1;
  }
  50%,
  100% {
    opacity: 0;
  }
}
</style>
