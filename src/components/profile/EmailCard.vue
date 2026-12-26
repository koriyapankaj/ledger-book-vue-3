<template>
  <Card>
    <CardHeader>
      <CardTitle>Email address</CardTitle>
      <CardDescription>
        You sign in with <span class="font-medium text-foreground break-all">{{ user.email }}</span>
      </CardDescription>
    </CardHeader>
    <CardContent>
      <p v-if="user.has_password === false" class="text-sm text-muted-foreground">
        To change your email, set a password first.
      </p>

      <!-- Step 2: the code proves that the new address is theirs -->
      <Form v-else-if="newEmail" key="code" :validation-schema="codeSchema" class="space-y-4" @submit="confirmCode">
        <p class="text-sm">
          Enter the 6-digit code we sent to <span class="font-medium break-all">{{ newEmail }}</span>
        </p>
        <FormField name="code" label="Code">
          <template #default="{ field, errorMessage }">
            <Input id="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" v-bind="field"
              :class="{ 'border-destructive': errorMessage }" />
          </template>
        </FormField>
        <div class="flex gap-2">
          <Button type="submit" :disabled="saving">
            <Loader2 v-if="saving" class="mr-2 h-4 w-4 animate-spin" />
            Confirm
          </Button>
          <Button type="button" variant="outline" :disabled="saving" @click="newEmail = ''">Cancel</Button>
        </div>
      </Form>

      <Form v-else key="email" :validation-schema="emailSchema" class="space-y-4" @submit="sendCode">
        <FormField name="email" label="New email">
          <template #default="{ field, errorMessage }">
            <Input id="email" type="email" autocomplete="email" v-bind="field"
              :class="{ 'border-destructive': errorMessage }" />
          </template>
        </FormField>
        <FormField name="email_password" label="Current password">
          <template #default="{ field, errorMessage }">
            <Input id="email_password" type="password" autocomplete="current-password" v-bind="field"
              :class="{ 'border-destructive': errorMessage }" />
          </template>
        </FormField>
        <Button type="submit" :disabled="saving">
          <Loader2 v-if="saving" class="mr-2 h-4 w-4 animate-spin" />
          Send code
        </Button>
      </Form>
    </CardContent>
  </Card>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { Loader2 } from '@lucide/vue';
import { Form, type GenericObject, type SubmissionContext } from 'vee-validate';
import * as yup from 'yup';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { FormField } from '@/components/ui/form';
import { useFormSubmit } from '@/composables/useFormSubmit';
import { authService } from '@/services/auth.service';
import { useAuthStore } from '@/stores/auth';
import type { User } from '@/types';
import { emailValidation } from '@/utils/validation';

defineProps<{ user: User }>();

const authStore = useAuthStore();
const { saving, submit } = useFormSubmit();

/** The address that is waiting for its code. */
const newEmail = ref('');

const emailSchema = yup.object({
  email: emailValidation,
  email_password: yup.string().required('Enter your current password'),
});
const codeSchema = yup.object({
  code: yup.string().trim().matches(/^\d{6}$/, 'Enter the 6-digit code'),
});

const sendCode = (values: GenericObject, form: SubmissionContext) =>
  submit(
    async () => {
      const response = await authService.requestNewEmail(values.email, values.email_password);
      newEmail.value = response.email;
      return response;
    },
    form,
    { current_password: 'email_password' }
  );

const confirmCode = (values: GenericObject, form: SubmissionContext) =>
  submit(async () => {
    const response = await authService.confirmNewEmail(values.code.trim());
    authStore.setUser(response.user);
    newEmail.value = '';
    return response;
  }, form);
</script>
