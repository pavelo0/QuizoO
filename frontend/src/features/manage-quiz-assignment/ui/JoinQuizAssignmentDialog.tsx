import {
  ASSIGNMENT_CODE_LENGTH,
  fetchQuizAssignmentByCode,
  joinPreviewPath,
  normalizeAssignmentCode,
} from '@/entities/quiz-assignment';
import { useI18n } from '@/shared/i18n/useI18n';
import { apiErrorText } from '@/shared/lib/apiErrorMessage';
import { Button } from '@/shared/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/ui/dialog';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import { useState } from 'react';
import { toast } from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';

export function JoinQuizAssignmentDialog() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState('');
  const [pending, setPending] = useState(false);

  const close = () => {
    if (pending) return;
    setOpen(false);
    setCode('');
  };

  const submit = async () => {
    const normalized = normalizeAssignmentCode(code);
    if (normalized.length !== ASSIGNMENT_CODE_LENGTH) {
      toast.error(t('assignments.codeInvalid'));
      return;
    }
    setPending(true);
    try {
      const found = await fetchQuizAssignmentByCode(normalized);
      setOpen(false);
      setCode('');
      void navigate(joinPreviewPath(found.code));
    } catch (error) {
      toast.error(apiErrorText(error, t));
    } finally {
      setPending(false);
    }
  };

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="outlineCompact"
        className="h-11 shrink-0 rounded-xl px-5"
        onClick={() => setOpen(true)}
      >
        {t('assignments.join')}
      </Button>
      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (!next) close();
          else setOpen(true);
        }}
      >
        <DialogContent className="rounded-[20px] border border-(--border-default) bg-(--bg-color) text-(--text-primary)">
          <div className="landing-rise grid gap-4">
            <DialogHeader>
              <DialogTitle className="font-(family-name:--font-syne) text-base">
                {t('assignments.joinTitle')}
              </DialogTitle>
              <DialogDescription className="font-(family-name:--font-dm-sans) text-(--text-secondary)">
                {t('assignments.joinHint')}
              </DialogDescription>
            </DialogHeader>
            <form
              className="grid gap-5"
              onSubmit={(event) => {
                event.preventDefault();
                void submit();
              }}
            >
              <div className="grid gap-2">
                <Label htmlFor="assignment-code">
                  {t('assignments.codeLabel')}
                </Label>
                <Input
                  id="assignment-code"
                  value={code}
                  autoComplete="off"
                  spellCheck={false}
                  maxLength={12}
                  placeholder={t('assignments.codePlaceholder')}
                  onChange={(event) => setCode(event.target.value)}
                />
              </div>
              <DialogFooter className="gap-3">
                <Button
                  type="button"
                  variant="outlineSoft"
                  size="outlineCompact"
                  onClick={close}
                >
                  {t('common.cancel')}
                </Button>
                <Button
                  type="submit"
                  variant="cta"
                  size="cta"
                  disabled={pending}
                >
                  {pending
                    ? t('common.loading')
                    : t('assignments.joinContinue')}
                </Button>
              </DialogFooter>
            </form>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
