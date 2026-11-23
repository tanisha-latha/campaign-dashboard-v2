<script setup lang="ts">
// Grey placeholder shown while a campaign loads (mockup: loading state).
const bars = [40, 32, 50, 62, 56, 38, 32, 68, 82, 75, 66, 58, 50, 54, 90, 100, 94, 82, 74, 64, 56, 70, 92, 106, 96, 84, 74, 66, 80, 94]
</script>

<template>
  <div aria-busy="true" aria-label="Loading campaign">
    <section class="card card-pad sk-head">
      <div class="sk-row">
        <div style="flex: 1">
          <span class="sk" style="width: 240px; height: 30px" />
          <span class="sk" style="width: 250px; margin-top: 12px" />
          <span class="sk" style="width: 236px; margin-top: 10px" />
        </div>
        <span class="sk sk-pill" />
        <span class="sk sk-pill" />
      </div>
      <span class="sk" style="width: 112px; height: 28px; margin-top: 22px" />
      <span class="sk" style="width: 100%; height: 10px; margin-top: 14px" />
    </section>

    <div class="sk-grid">
      <div class="sk-main">
        <div class="sk-two">
          <div v-for="n in 2" :key="n" class="card card-pad">
            <span class="sk" style="width: 98px" /><span class="sk" style="width: 100px; height: 28px; margin: 10px 0" /><span class="sk" style="width: 148px" />
          </div>
        </div>
        <div class="card card-pad">
          <span class="sk" style="width: 190px; height: 16px" />
          <span class="sk" style="width: 248px; margin-top: 8px" />
          <div class="sk-bars">
            <span v-for="(h, i) in bars" :key="i" class="sk" :style="{ height: `${h * 1.6}px` }" />
          </div>
        </div>
        <div class="card card-pad">
          <span class="sk" style="width: 160px; height: 16px" />
          <span class="sk" style="width: 330px; margin-top: 8px" />
          <span v-for="n in 5" :key="n" class="sk" style="width: 100%; margin-top: 18px" />
        </div>
      </div>
      <div class="sk-main">
        <div class="card card-pad">
          <span class="sk" style="width: 152px; height: 14px" />
          <span v-for="n in 6" :key="n" class="sk" style="width: 100%; margin-top: 18px" />
        </div>
        <div v-for="n in 3" :key="n" class="card card-pad">
          <span class="sk" style="width: 112px" /><span class="sk" style="width: 60px; height: 18px; margin: 10px 0" /><span class="sk" style="width: 152px" />
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.sk-head { margin-bottom: 16px; }
.sk-row { display: flex; gap: 10px; align-items: flex-start; }
.sk-pill { width: 176px; height: 38px; border-radius: 999px; }
.sk-grid { display: grid; grid-template-columns: minmax(0, 1fr) 300px; gap: 16px; align-items: start; }
.sk-main { display: grid; gap: 16px; }
.sk-two { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
.sk-bars { display: flex; align-items: flex-end; gap: 4px; height: 180px; margin-top: 16px; }
.sk-bars .sk { flex: 1; border-radius: 2px 2px 0 0; }
@media (max-width: 820px) {
  .sk-grid { grid-template-columns: 1fr; }
  .sk-row .sk-pill { display: none; }
}
</style>
