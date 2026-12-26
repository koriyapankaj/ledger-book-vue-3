<template>
  <GuestLayout>
    <div class="flex min-h-[calc(100vh-12rem)] items-center justify-center">
      <Card class="w-full max-w-md">
        <CardHeader class="space-y-1">
          <CardTitle class="text-2xl font-bold">Forgot your password?</CardTitle>
          <CardDescription>
            Enter your email and we will send you a link to set a new one.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Alert v-if="sentMessage" role="status">
            <MailCheck class="h-4 w-4" />
            <AlertDescription>
              {{ sentMessage }} If nothing arrives in a few minutes, check your spam folder.
            </AlertDescription>
          </Alert>

          <Form v-else :validation-schema="schema" @submit="handleSubmit">
            <div class="space-y-4">
              <FormField name="email" label="Email">
                <template #default="{ field, errorMessage }">
                  <Input id="email" type="email" autocomplete="email" placeholder="john@example.com" v-bind="field"
                    :class="{ 'border-destructive': errorMessage }" />
                </template>
              </FormField>

              <Alert v-if="error" variant="destructive">
                <AlertCircle class="h-4 w-4" />
                <AlertDescription>{{ error }}</AlertDescription>
              </Alert>

              <Button type="submit" class="w-full" :disabled="loading">
                <Loader2 v-if="loading" class="mr-2 h-4 w-4 animate-spin" />
                {{ loading ? 'Sending...' : 'Send link' }}
              </Button>
            </div>
          </Form>

          <div class="mt-4 text-center text-sm">
            <router-link to="/login" class="text-primary hover:underline">Back to sign in</router-link>
          </div>
        </CardContent>
      </Card>
    </div>
  </GuestLayout>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { AlertCircle, Loader2, MailCheck } from '@lucide/vue';
import { Form, type GenericObject } from 'vee-validate';
import * as yup from 'yup';
import GuestLayout from '@/layouts/GuestLayout.vue';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { FormField } from '@/components/ui/form';
import { authService } from '@/services/auth.service';
import { getErrorMessage } from '@/utils/errors';
import { emailValidation } from '@/utils/validation';

const schema = yup.object({ email: emailValidation });

const loading = ref(false);
const error = ref('');
const sentMessage = ref('');

const handleSubmit = async (values: GenericObject) => {
  loading.value = true;
  error.value = '';
  try {
    sentMessage.value = (await authService.forgotPassword(values.email)).message;
  } catch (err) {
    error.value = getErrorMessage(err);
  } finally {
    loading.value = false;
  }
};
</script>
