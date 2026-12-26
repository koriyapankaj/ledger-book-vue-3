<template>
  <Card>
    <CardHeader>
      <CardTitle>Password</CardTitle>
      <CardDescription v-if="user.has_password">
        Changing it logs out your other devices and connected AI apps, such as Claude. You stay logged in here.
      </CardDescription>
      <CardDescription v-else>
        You sign in with Google and have no password yet. We can email you a link to set one. Google keeps working.
      </CardDescription>
    </CardHeader>
    <CardContent>
      <Form v-if="user.has_password" :validation-schema="schema" class="space-y-4" @submit="changePassword">
        <!-- Tells password managers which login this is -->
        <input type="text" autocomplete="username" :value="user.email" hidden readonly />
        <FormField name="current_password" label="Current password">
          <template #default="{ field, errorMessage }">
            <Input id="current_password" type="password" autocomplete="current-password" v-bind="field"
              :class="{ 'border-destructive': errorMessage }" />
          </template>
        </FormField>
        <NewPasswordFields />
        <div class="flex flex-wrap items-center gap-4">
          <Button type="submit" :disabled="saving">
            <Loader2 v-if="saving" class="mr-2 h-4 w-4 animate-spin" />
            Change password
          </Button>
          <router-link to="/forgot-password" class="text-sm text-primary hover:underline">Forgot it?</router-link>
        </div>
      </Form>

      <p v-else-if="linkSent" class="text-sm" role="status">
        Check your inbox at <span class="font-medium break-all">{{ user.email }}</span>. After you set the password, sign
        in again.
      </p>

      <Button v-else :disabled="saving" @click="sendLink">
        <Loader2 v-if="saving" class="mr-2 h-4 w-4 animate-spin" />
        Email me a link
      </Button>
    </CardContent>
  </Card>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { Loader2 } from '@lucide/vue';
import { Form, type GenericObject, type SubmissionContext } from 'vee-validate';
import * as yup from 'yup';
import NewPasswordFields from '@/components/auth/NewPasswordFields.vue';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { FormField } from '@/components/ui/form';
import { useFormSubmit } from '@/composables/useFormSubmit';
import { authService } from '@/services/auth.service';
import { useAuthStore } from '@/stores/auth';
import type { ChangePasswordData, User } from '@/types';
import { newPasswordSchema } from '@/utils/validation';

const props = defineProps<{ user: User }>();

const authStore = useAuthStore();
const { saving, submit } = useFormSubmit();
const linkSent = ref(false);

const schema = newPasswordSchema.shape({
  current_password: yup.string().required('Enter your current password'),
});

const changePassword = async (values: GenericObject, form: SubmissionContext) => {
  const saved = await submit(async () => {
    const response = await authService.changePassword(values as ChangePasswordData);
    authStore.setUser(response.user);
    return response;
  }, form);

  if (saved) form.resetForm();
};

const sendLink = async () => {
  linkSent.value = await submit(async () => {
    await authService.forgotPassword(props.user.email);
    return { message: 'Check your inbox for the link. It works for 60 minutes.' };
  });
};
</script>
