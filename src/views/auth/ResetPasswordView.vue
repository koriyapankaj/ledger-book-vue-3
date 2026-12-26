<template>
  <GuestLayout>
    <div class="flex min-h-[calc(100vh-12rem)] items-center justify-center">
      <Card class="w-full max-w-md">
        <CardHeader class="space-y-1">
          <CardTitle class="text-2xl font-bold">Set a new password</CardTitle>
          <CardDescription v-if="linkWorks && !done">
            For <span class="font-medium text-foreground">{{ email }}</span>
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div v-if="done" class="space-y-4">
            <Alert role="status">
              <CheckCircle2 class="h-4 w-4" />
              <AlertDescription>
                Your password is set. You have been logged out everywhere, so please sign in with it.
              </AlertDescription>
            </Alert>
            <Button class="w-full" @click="router.push('/login')">Sign in</Button>
          </div>

          <div v-else-if="!linkWorks" class="space-y-4">
            <Alert variant="destructive">
              <AlertCircle class="h-4 w-4" />
              <AlertDescription>This link does not work any more. Please ask for a new one.</AlertDescription>
            </Alert>
            <Button class="w-full" @click="router.push('/forgot-password')">Get a new link</Button>
          </div>

          <Form v-else :validation-schema="newPasswordSchema" @submit="handleSubmit">
            <div class="space-y-4">
              <NewPasswordFields />

              <Alert v-if="error" variant="destructive">
                <AlertCircle class="h-4 w-4" />
                <AlertDescription>{{ error }}</AlertDescription>
              </Alert>

              <Button type="submit" class="w-full" :disabled="loading">
                <Loader2 v-if="loading" class="mr-2 h-4 w-4 animate-spin" />
                {{ loading ? 'Saving...' : 'Set password' }}
              </Button>
            </div>
          </Form>
        </CardContent>
      </Card>
    </div>
  </GuestLayout>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { AlertCircle, CheckCircle2, Loader2 } from '@lucide/vue';
import { Form, type GenericObject } from 'vee-validate';
import GuestLayout from '@/layouts/GuestLayout.vue';
import NewPasswordFields from '@/components/auth/NewPasswordFields.vue';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { authService } from '@/services/auth.service';
import { useAuthStore } from '@/stores/auth';
import { getErrorMessage, getValidationErrors } from '@/utils/errors';
import { newPasswordSchema } from '@/utils/validation';

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();

// The email puts these behind a #, so they never reach a server log.
const link = computed(() => new URLSearchParams(route.hash.slice(1)));
const token = computed(() => link.value.get('token') ?? '');
const email = computed(() => link.value.get('email') ?? '');

const refused = ref(false);
const linkWorks = computed(() => !!token.value && !!email.value && !refused.value);
const loading = ref(false);
const error = ref('');
const done = ref(false);

const handleSubmit = async (values: GenericObject) => {
  loading.value = true;
  error.value = '';
  try {
    await authService.resetPassword({
      email: email.value,
      token: token.value,
      password: values.password,
      password_confirmation: values.password_confirmation,
    });
    // The reset ended every login, also one in this browser.
    authStore.clearAuth();
    done.value = true;
  } catch (err) {
    refused.value = !!getValidationErrors(err).token;
    error.value = getErrorMessage(err);
  } finally {
    loading.value = false;
  }
};
</script>
