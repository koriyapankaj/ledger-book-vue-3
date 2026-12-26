<template>
  <AuthLayout>
    <div class="max-w-2xl space-y-6">
      <div>
        <h1 class="text-3xl font-bold wrap-break-word">Profile</h1>
        <p class="text-muted-foreground">Your details, email and password</p>
      </div>

      <template v-if="user && loaded">
        <ProfileDetailsCard :user="user" />
        <EmailCard :user="user" />
        <PasswordCard :user="user" />
      </template>
      <div v-else-if="error" class="space-y-4">
        <Alert variant="destructive">
          <AlertCircle class="h-4 w-4" />
          <AlertDescription>{{ error }}</AlertDescription>
        </Alert>
        <Button variant="outline" @click="load">Try again</Button>
      </div>
      <Loader2 v-else class="mx-auto h-8 w-8 animate-spin text-muted-foreground" />
    </div>
  </AuthLayout>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { AlertCircle, Loader2 } from '@lucide/vue';
import AuthLayout from '@/layouts/AuthLayout.vue';
import EmailCard from '@/components/profile/EmailCard.vue';
import PasswordCard from '@/components/profile/PasswordCard.vue';
import ProfileDetailsCard from '@/components/profile/ProfileDetailsCard.vue';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { authService } from '@/services/auth.service';
import { useAuthStore } from '@/stores/auth';
import { getErrorMessage } from '@/utils/errors';

const authStore = useAuthStore();
const user = computed(() => authStore.user);

// The copy saved in this browser may be old, so ask the server before showing the forms.
const loaded = ref(false);
const error = ref('');

const load = async () => {
  error.value = '';
  try {
    authStore.setUser((await authService.me()).user);
    loaded.value = true;
  } catch (err) {
    error.value = getErrorMessage(err);
  }
};

onMounted(load);
</script>
