<script setup lang="ts">
// Sidebar on desktop. On phones: a top bar with a menu button that opens the
// same navigation as a panel sliding over the page.
const menuOpen = ref(false)
const route = useRoute()
const closeBtn = ref<HTMLButtonElement | null>(null)

const onCampaigns = computed(() => route.path === '/' || route.path.startsWith('/campaigns'))

watch(() => route.fullPath, () => { menuOpen.value = false })
watch(menuOpen, async (open) => {
  if (open) {
    await nextTick()
    closeBtn.value?.focus()
  }
})

function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape') menuOpen.value = false
}
onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
</script>

<template>
  <div class="shell">
    <!-- Desktop sidebar -->
    <aside class="sidebar">
      <NuxtLink to="/" class="logo" aria-label="Campaigns home"><AppLogo /></NuxtLink>
      <nav class="nav" aria-label="Main">
        <NuxtLink to="/" class="nav-item" :class="{ active: onCampaigns }"><AppIcon name="grid" /> Campaigns</NuxtLink>
      </nav>
      <div class="who">
        <span class="who-icon"><AppIcon name="user" /></span>
        <span><strong>Team member</strong><span class="muted">Reader · Internal</span></span>
      </div>
    </aside>

    <!-- Phone top bar -->
    <header class="topbar">
      <NuxtLink to="/" class="logo" aria-label="Campaigns home"><AppLogo /></NuxtLink>
      <button class="icon-btn" type="button" aria-label="Open menu" :aria-expanded="menuOpen" aria-controls="drawer" @click="menuOpen = true">
        <AppIcon name="menu" :size="24" />
      </button>
    </header>

    <!-- Phone menu panel -->
    <div v-if="menuOpen" class="backdrop" @click="menuOpen = false" />
    <aside v-if="menuOpen" id="drawer" class="drawer" role="dialog" aria-modal="true" aria-label="Menu">
      <div class="drawer-head">
        <NuxtLink to="/" class="logo" aria-label="Campaigns home"><AppLogo /></NuxtLink>
        <button ref="closeBtn" class="icon-btn" type="button" aria-label="Close menu" @click="menuOpen = false">
          <AppIcon name="close" :size="22" />
        </button>
      </div>
      <nav class="nav" aria-label="Main">
        <NuxtLink to="/" class="nav-item" :class="{ active: onCampaigns }"><AppIcon name="grid" :size="20" /> Campaigns</NuxtLink>
      </nav>
      <div class="who">
        <span class="who-icon"><AppIcon name="user" /></span>
        <span><strong>Team member</strong><span class="muted">Reader · Internal</span></span>
      </div>
    </aside>

    <main class="main">
      <slot />
    </main>
  </div>
</template>

<style scoped>
.shell { display: grid; grid-template-columns: var(--sidebar) 1fr; min-height: 100vh; }
.sidebar { background: var(--surface); border-right: 1px solid var(--border); padding: 22px 16px; position: sticky; top: 0; height: 100vh; }
.logo { display: inline-flex; text-decoration: none; margin-bottom: 26px; }
.nav { display: grid; gap: 8px; }
.nav-item { display: flex; align-items: center; gap: 10px; padding: 10px 12px; border-radius: var(--radius-sm); text-decoration: none; font-weight: 600; color: var(--muted); }
.nav-item:hover { background: var(--track); color: var(--text); }
.nav-item.active { background: var(--accent-soft); color: var(--accent); }
.who { display: flex; gap: 10px; align-items: center; padding: 24px 8px 0; font-size: 14px; }
.who strong, .who .muted { display: block; }
.who .muted { font-size: 12px; }
.who-icon { width: 34px; height: 34px; border-radius: 50%; border: 1px solid var(--border); display: grid; place-items: center; color: var(--muted); }
.topbar, .backdrop, .drawer { display: none; }
.main { min-width: 0; }

@media (max-width: 820px) {
  .shell { grid-template-columns: 1fr; }
  .sidebar { display: none; }
  .topbar {
    display: flex; justify-content: space-between; align-items: center; position: sticky; top: 0; z-index: 10;
    background: var(--surface); border-bottom: 1px solid var(--border); padding: 10px 16px;
  }
  .topbar .logo, .drawer .logo { margin-bottom: 0; }
  .backdrop { display: block; position: fixed; inset: 0; z-index: 20; background: rgb(0 0 0 / 0.45); }
  .drawer {
    display: block; position: fixed; inset: 0 auto 0 0; z-index: 21; width: min(300px, 80vw);
    background: var(--surface); padding: 18px 16px; box-shadow: 4px 0 24px rgb(0 0 0 / 0.15);
  }
  .drawer-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 18px; }
  .drawer .nav-item { font-size: 17px; padding: 12px; }
}
</style>
