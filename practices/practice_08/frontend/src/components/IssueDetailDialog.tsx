import {
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  Typography,
} from '@mui/material';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import { ISSUE_TYPE_STYLES } from '../theme';
import type { IssueItem } from '../types';

export interface IssueDetailDialogProps {
  issue: IssueItem | null;
  onClose: () => void;
}

export function IssueDetailDialog({ issue, onClose }: IssueDetailDialogProps) {
  if (!issue) {
    return null;
  }

  const typeStyle =
    ISSUE_TYPE_STYLES[issue.type] || ISSUE_TYPE_STYLES['needs-triage'];

  return (
    <Dialog
      open={Boolean(issue)}
      onClose={onClose}
      fullWidth
      maxWidth="sm"
      aria-labelledby="issue-dialog-title"
    >
      <DialogTitle id="issue-dialog-title">
        <Stack
          direction="row"
          justifyContent="space-between"
          alignItems="center"
          spacing={1}
          flexWrap="wrap"
        >
          <span>
            #{issue.number} · {issue.title}
          </span>
          <Chip
            size="small"
            label={
              typeof issue.confidence === 'number'
                ? `${typeStyle.label} · ${issue.confidence.toFixed(2)}`
                : typeStyle.label
            }
            sx={{
              bgcolor: typeStyle.bg,
              color: typeStyle.color,
              fontWeight: 600,
            }}
          />
        </Stack>
      </DialogTitle>
      <DialogContent dividers>
        <Stack spacing={1.5}>
          <Typography variant="body2" color="text.secondary">
            Статус: <strong>{issue.state}</strong> · Автор:{' '}
            <strong>{issue.author}</strong>
          </Typography>
          <Typography variant="body1" sx={{ whiteSpace: 'pre-wrap' }}>
            {issue.body ? issue.body : 'Описание не указано.'}
          </Typography>
          {issue.type === 'needs-triage' && (
            <Typography variant="body2" color="warning.dark">
              Низкая уверенность классификатора — требуется ручной разбор
              (лейбл needs-triage, автокомментарий не публикуется).
            </Typography>
          )}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        {issue.url && (
          <Button
            component="a"
            href={issue.url}
            target="_blank"
            rel="noopener noreferrer"
            variant="outlined"
            endIcon={<OpenInNewIcon />}
          >
            Открыть на GitHub
          </Button>
        )}
        <Button onClick={onClose} variant="contained">
          Закрыть
        </Button>
      </DialogActions>
    </Dialog>
  );
}
