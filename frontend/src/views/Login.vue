<template>
  <div class="columns">
    <div class="column is-4 is-offset-4">
      <div class="box">
        <h1 class="title has-text-centered">ورود</h1>
        <form @submit.prevent="login">
          <div class="field">
            <div class="control"><input class="input" v-model="username" type="text" placeholder="نام کاربری"></div>
          </div>
          <div class="field">
            <div class="control"><input class="input" v-model="password" type="password" placeholder="رمز عبور"></div>
          </div>
          <button type="submit" class="button is-primary is-outlined is-fullwidth">ورود</button>
        </form>
        <p class="has-text-centered is-size-7 has-text-grey mt-1">
          این نسخه بدون احراز هویت کار می‌کند؛ ورود لازم نیست.
        </p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { notify } from '../utils.js'

const username = ref('')
const password = ref('')
const router = useRouter()

function login () {
  notify('ورود', 'به حسابدار خوش آمدید', 'info')
  router.push('/dashboard')
}
</script>
