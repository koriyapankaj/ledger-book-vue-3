import { ref } from 'vue';
import type { SubmissionContext } from 'vee-validate';
import { useToast } from '@/components/ui/toast/use-toast';
import { getErrorMessage, getValidationErrors } from '@/utils/errors';

/**
 * Sends a form: shows the server's answer as a toast and its field errors under the fields.
 * Resolves to true when it was saved.
 */
export function useFormSubmit() {
  const { toast } = useToast();
  const saving = ref(false);

  async function submit(
    send: () => Promise<{ message: string }>,
    form?: SubmissionContext,
    /** Field names that differ from the server's, as { server: form }. */
    fieldNames: Record<string, string> = {}
  ): Promise<boolean> {
    if (saving.value) return false;

    saving.value = true;
    try {
      const { message } = await send();
      toast({ title: 'Success', description: message });
      return true;
    } catch (err) {
      const errors = Object.entries(getValidationErrors(err)).map(([name, text]) => [fieldNames[name] ?? name, text]);
      form?.setErrors(Object.fromEntries(errors));
      toast({ title: 'Error', description: getErrorMessage(err), variant: 'destructive' });
      return false;
    } finally {
      saving.value = false;
    }
  }

  return { saving, submit };
}
