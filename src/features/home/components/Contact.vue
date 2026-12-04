<script setup lang="ts">
import { ref, onMounted, onUnmounted } from "vue";
import { transitions } from "../../../animations";
import { t } from "../../../i18n/utils/translate";
import Social from "../../../components/Social.vue";
import ArrowRightLong from "../../../components/icons/ArrowRightLong.vue";

const contactElement = ref<HTMLElement | null>(null);

onMounted(() => {
  if (contactElement.value) {
    transitions.contact.setup(contactElement.value);
  }
});

onUnmounted(() => {
  transitions.contact.destroy();
});
</script>

<template>
  <div class="contact grid" ref="contactElement">
    <div class="contact-content">
      <h2 class="contact-title" v-html="t('lets-work-together')"></h2>
      <Social variant="background" />
      <a
        href="/cv-blower-bosques.pdf"
        download="CV-Blower-Bosques.pdf"
        class="contact-cv children-unclickable"
        data-cursor="arrow-external"
        data-sound="click"
        data-hoversound="hover"
      >
        <div class="contact-cv-meta">
          <span class="contact-cv-led" aria-hidden="true"></span>
          <span class="contact-cv-cmd">&gt; ./cv-blower-bosques.pdf</span>
          <span class="contact-cv-badge">PDF</span>
        </div>
        <div class="contact-cv-title">{{ t("cv-sheet") }}</div>
        <p class="contact-cv-sub">{{ t("cv-subtitle") }}</p>
        <div class="contact-cv-action">
          <span>{{ t("download-cv") }}</span>
          <ArrowRightLong class="contact-cv-arrow" />
        </div>
      </a>
    </div>
  </div>
</template>

<style scoped lang="scss">
.contact {
  width: 100%;
  max-width: calc(var(--svw) * 100);
  overflow: hidden;
  min-height: calc(var(--lvh) * 100);
  padding: var(--space-outer);
  padding-top: var(--space-lg);

  @include mixins.mq("md") {
    padding-top: var(--space-xxl);
  }

  &-content {
    position: relative;
    padding-top: var(--space-md);
    grid-column: 1 / 13;
    display: flex;
    flex-direction: column;
    gap: var(--space-md);

    @include mixins.mq("sm") {
      grid-column: 1 / 8;
    }

    @include mixins.mq("md") {
      gap: var(--space-xl);
      grid-column: 1 / 6;
      padding-top: var(--space-lg);
    }

    @include mixins.mq("lg") {
      grid-column: 2 / 6;
    }
  }

  &-title {
    font-weight: 900;
    letter-spacing: 0.02em;
    font-size: var(--font-size-title-md);

    @include mixins.mq("sm") {
      font-size: var(--font-size-title-lg);
    }

    @include mixins.mq("xl") {
      font-size: var(--font-size-title-xl);
    }
  }

  &-cv {
    display: flex;
    flex-direction: column;
    gap: 8px;
    max-width: 440px;
    padding: 16px 18px;
    border-radius: var(--radius-lg);
    border: 1px solid rgba(0, 255, 68, 0.42);
    background: linear-gradient(155deg, rgba(4, 14, 7, 0.92) 0%, rgba(7, 22, 11, 0.88) 100%);
    box-shadow:
      0 14px 36px rgba(0, 0, 0, 0.5),
      0 0 22px rgba(0, 255, 68, 0.08);
    backdrop-filter: blur(8px);
    transition:
      border-color 0.22s ease,
      box-shadow 0.22s ease,
      transform 0.22s ease;

    &-meta {
      display: flex;
      align-items: center;
      gap: 8px;
      font-family: "ProFontWindows", monospace;
      font-size: var(--font-size-xs);
      color: var(--color-orange-400);
    }

    &-led {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background-color: var(--color-orange-400);
      box-shadow: 0 0 8px var(--color-orange-400);
    }

    &-cmd {
      letter-spacing: 0.04em;
    }

    &-badge {
      margin-left: auto;
      padding: 2px 7px;
      border-radius: 4px;
      border: 1px solid rgba(0, 255, 68, 0.4);
      background: rgba(0, 255, 68, 0.12);
      font-size: 11px;
      font-weight: 700;
    }

    &-title {
      font-weight: 800;
      font-size: var(--font-size-lg);
      color: var(--color-text-400);
    }

    &-sub {
      font-size: var(--font-size-sm);
      color: var(--color-text-300);
      line-height: 1.35;
    }

    &-action {
      margin-top: 4px;
      display: inline-flex;
      align-items: center;
      gap: 8px;
      width: fit-content;
      padding: 8px 14px;
      border-radius: var(--radius-sm);
      background: var(--color-orange-400);
      color: #041006;
      font-weight: 800;
      font-size: var(--font-size-xs);
      text-transform: uppercase;
      letter-spacing: 0.04em;
      transition: box-shadow 0.22s ease;
    }

    &-arrow {
      width: 15px;
      --icon-color: #041006;
      transform: rotate(90deg);
      transition: transform 0.22s ease;
    }

    @include mixins.hover {
      &:hover {
        border-color: var(--color-orange-400);
        box-shadow:
          0 16px 40px rgba(0, 0, 0, 0.6),
          0 0 28px rgba(0, 255, 68, 0.22);
        transform: translateY(-2px);

        .contact-cv-action {
          box-shadow: 0 0 18px rgba(0, 255, 68, 0.45);
        }

        .contact-cv-arrow {
          transform: rotate(90deg) translateX(3px);
        }
      }
    }
  }
}
</style>
