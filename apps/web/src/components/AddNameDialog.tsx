import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Stack,
} from '@mui/material';
import { useUpdateUser } from '@repo/features/users/client';
import { z } from 'zod';
import { useSignedInUserId } from '#/features/auth/useSignedInUserId';
import { useAppForm } from '#/hooks/form';

const formSchema = z.object({
  name: z.string().min(1),
});

interface Props {
  open: boolean;
  onClose: (addedName: boolean) => void;
}

export function AddNameDialog({ open, onClose }: Props) {
  const userId = useSignedInUserId();
  const updateUser = useUpdateUser();
  const form = useAppForm({
    defaultValues: {
      name: '',
    },
    validators: {
      onSubmit: formSchema,
    },
    onSubmit: ({ value }) => {
      const parsed = formSchema.parse(value);

      updateUser.mutate(
        {
          params: { id: userId },
          body: { name: parsed.name },
        },
        {
          onSuccess: () => {
            onClose(true);
          },
        },
      );
    },
  });

  return (
    <Dialog
      open={open}
      onClose={() => {
        onClose(false);
      }}
      maxWidth="xs"
      fullWidth
    >
      {/* The form lives inside the dialog: Dialog renders in a portal, so a form around it
          would not contain the submit button in the DOM. */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          e.stopPropagation();
          void form.handleSubmit();
        }}
      >
        <DialogTitle>Add your name</DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ mb: 2 }}>
            Add your name so others know who you are.
          </DialogContentText>
          <Stack spacing={2}>
            <form.AppField
              name="name"
              children={(field) => (
                <field.TextField label="Name" fullWidth autoComplete="name" required />
              )}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => {
              onClose(false);
            }}
            variant="text"
          >
            Cancel
          </Button>
          <Button type="submit" variant="contained" loading={updateUser.isPending}>
            Save
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
