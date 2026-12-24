import { useRef, useState } from 'react';
import {
  Alert,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import SendIcon from '@mui/icons-material/Send';
import ReplayIcon from '@mui/icons-material/Replay';
import type { CreateIssueRequest, IssueItem } from '../types';

export interface IssueFormProps {
  onSubmit: (payload: CreateIssueRequest) => Promise<IssueItem>;
  onCreated?: (issue: IssueItem) => void;
}

interface FieldErrors {
  title?: string;
  body?: string;
}

export function validateIssueInput(title: string, body: string): FieldErrors {
  const errors: FieldErrors = {};
  const trimmedTitle = title.trim();
  if (!trimmedTitle) {
    errors.title = 'Введите заголовок обращения';
  } else if (trimmedTitle.length < 3) {
    errors.title = 'Заголовок должен содержать минимум 3 символа';
  } else if (trimmedTitle.length > 140) {
    errors.title = 'Заголовок не должен превышать 140 символов';
  }
  if (body.trim().length > 4000) {
    errors.body = 'Описание не должно превышать 4000 символов';
  }
  return errors;
}

export function IssueForm({ onSubmit, onCreated }: IssueFormProps) {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [createdIssue, setCreatedIssue] = useState<IssueItem | null>(null);

  // Синхронный ref-замок исключает двойную отправку при быстром двойном клике или повторном Enter
  // ещё до завершения цикла рендера React state.
  const submittingRef = useRef(false);

  const performSubmit = async () => {
    if (submittingRef.current) {
      return;
    }

    const errors = validateIssueInput(title, body);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setCreatedIssue(null);
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);
    setFieldErrors({});
    setSubmitError(null);
    setCreatedIssue(null);

    try {
      const issue = await onSubmit({
        title: title.trim(),
        body: body.trim(),
      });
      setCreatedIssue(issue);
      setTitle('');
      setBody('');
      onCreated?.(issue);
    } catch (err) {
      const msg =
        err instanceof Error && err.message
          ? err.message
          : 'Не удалось отправить заявку. Проверьте соединение.';
      setSubmitError(msg);
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  const handleFormSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    void performSubmit();
  };

  return (
    <Card component="section" aria-label="Форма создания заявки">
      <CardContent sx={{ p: 2.5 }}>
        <Typography variant="h2" gutterBottom>
          Новое обращение
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Заявка уйдёт в n8n → AI-классификатор → GitHub Issue
        </Typography>

        {createdIssue && (
          <Alert severity="success" sx={{ mb: 2 }} role="status">
            <Typography variant="body2" fontWeight={600}>
              Заявка #{createdIssue.number} создана и классифицирована!
            </Typography>
            <Typography variant="body2">
              Тип: <strong>{createdIssue.type}</strong>
              {typeof createdIssue.confidence === 'number'
                ? ` (уверенность ${createdIssue.confidence.toFixed(2)})`
                : ''}
              {createdIssue.needsTriage
                ? ' · Отправлено в ручной разбор (needs-triage).'
                : ` · Лейбл ${createdIssue.type} проставлен через n8n.`}
            </Typography>
          </Alert>
        )}

        {submitError && (
          <Alert
            severity="error"
            sx={{ mb: 2 }}
            role="alert"
            action={
              <Button
                color="inherit"
                size="small"
                startIcon={<ReplayIcon />}
                onClick={() => void performSubmit()}
                disabled={isSubmitting}
              >
                Повторить
              </Button>
            }
          >
            <Typography variant="body2" fontWeight={600}>
              {submitError}
            </Typography>
            <Typography variant="body2">
              Введённые данные сохранены — исправьте поля или повторите отправку.
            </Typography>
          </Alert>
        )}

        <form onSubmit={handleFormSubmit} noValidate>
          <Stack spacing={2}>
            <TextField
              id="issue-title"
              name="title"
              label="Заголовок обращения"
              required
              value={title}
              disabled={isSubmitting}
              placeholder="Например: Ошибка расчёта скидки в Cart.total()"
              error={Boolean(fieldErrors.title)}
              helperText={
                fieldErrors.title ||
                'Кратко опишите проблему или идею (от 3 до 140 символов)'
              }
              onChange={(e) => {
                setTitle(e.target.value);
                if (fieldErrors.title) {
                  setFieldErrors((prev) => ({ ...prev, title: undefined }));
                }
              }}
            />

            <TextField
              id="issue-body"
              name="body"
              label="Подробное описание"
              multiline
              minRows={4}
              value={body}
              disabled={isSubmitting}
              placeholder="Шаги воспроизведения, ожидаемый результат или детали задачи..."
              error={Boolean(fieldErrors.body)}
              helperText={
                fieldErrors.body ||
                'Если описание расплывчатое — n8n назначит лейбл needs-triage'
              }
              onChange={(e) => {
                setBody(e.target.value);
                if (fieldErrors.body) {
                  setFieldErrors((prev) => ({ ...prev, body: undefined }));
                }
              }}
            />

            <Button
              type="submit"
              variant="contained"
              size="large"
              fullWidth
              disabled={isSubmitting}
              startIcon={
                isSubmitting ? (
                  <CircularProgress size={18} color="inherit" />
                ) : (
                  <SendIcon />
                )
              }
            >
              {isSubmitting
                ? 'Классификация и создание Issue...'
                : 'Отправить заявку'}
            </Button>
          </Stack>
        </form>
      </CardContent>
    </Card>
  );
}
