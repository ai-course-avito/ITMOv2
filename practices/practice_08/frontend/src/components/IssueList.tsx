import {
  Alert,
  Box,
  Button,
  Card,
  CardActionArea,
  CardContent,
  Chip,
  Skeleton,
  Stack,
  Tab,
  Tabs,
  Typography,
} from '@mui/material';
import RefreshIcon from '@mui/icons-material/Refresh';
import { ISSUE_TYPE_STYLES } from '../theme';
import type { IssueItem, IssueType } from '../types';

export type FilterValue = 'all' | IssueType;

export interface IssueListProps {
  issues: IssueItem[];
  loading: boolean;
  error: string | null;
  filter: FilterValue;
  highlightedNumber?: number | null;
  onFilterChange: (value: FilterValue) => void;
  onRefresh: () => void;
  onSelectIssue: (issue: IssueItem) => void;
}

const FILTER_TABS: { value: FilterValue; label: string }[] = [
  { value: 'all', label: 'Все' },
  { value: 'bug', label: 'bug' },
  { value: 'feature', label: 'feature' },
  { value: 'task', label: 'task' },
  { value: 'needs-triage', label: 'needs-triage' },
];

export function IssueList({
  issues,
  loading,
  error,
  filter,
  highlightedNumber,
  onFilterChange,
  onRefresh,
  onSelectIssue,
}: IssueListProps) {
  const filtered =
    filter === 'all' ? issues : issues.filter((item) => item.type === filter);

  return (
    <Card component="section" aria-label="Список обращений">
      <CardContent sx={{ p: 2.5 }}>
        <Stack
          direction="row"
          justifyContent="space-between"
          alignItems="flex-start"
          flexWrap="wrap"
          gap={1}
          sx={{ mb: 1.5 }}
        >
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="h2">Обращения в репозитории</Typography>
            <Typography variant="body2" color="text.secondary">
              Живые данные из GitHub через n8n webhook
            </Typography>
          </Box>
          <Button
            variant="outlined"
            size="small"
            startIcon={<RefreshIcon />}
            onClick={onRefresh}
            disabled={loading}
            sx={{ flexShrink: 0, whiteSpace: 'nowrap' }}
          >
            Обновить
          </Button>
        </Stack>

        <Tabs
          value={filter}
          onChange={(_, val: FilterValue) => onFilterChange(val)}
          variant="scrollable"
          scrollButtons="auto"
          aria-label="Фильтр обращений по типу"
          sx={{ borderBottom: 1, borderColor: 'divider', mb: 2 }}
        >
          {FILTER_TABS.map((tab) => {
            const count =
              tab.value === 'all'
                ? issues.length
                : issues.filter((i) => i.type === tab.value).length;
            return (
              <Tab
                key={tab.value}
                value={tab.value}
                label={`${tab.label} (${count})`}
              />
            );
          })}
        </Tabs>

        {loading && (
          <Stack spacing={1.5} aria-busy="true" role="status">
            <Typography variant="body2" color="text.secondary">
              Загрузка обращений...
            </Typography>
            <Skeleton variant="rounded" height={82} />
            <Skeleton variant="rounded" height={82} />
            <Skeleton variant="rounded" height={82} />
          </Stack>
        )}

        {!loading && error && (
          <Alert
            severity="error"
            role="alert"
            action={
              <Button color="inherit" size="small" onClick={onRefresh}>
                Повторить
              </Button>
            }
          >
            <Typography variant="body2" fontWeight={600}>
              Ошибка загрузки списка обращений
            </Typography>
            <Typography variant="body2">{error}</Typography>
          </Alert>
        )}

        {!loading && !error && filtered.length === 0 && (
          <Box
            sx={{
              textAlign: 'center',
              py: 5,
              px: 2,
              border: '1px dashed',
              borderColor: 'divider',
              borderRadius: 2,
            }}
          >
            <Typography variant="body1" fontWeight={600} gutterBottom>
              {issues.length === 0
                ? 'Заявок пока нет'
                : 'По выбранному фильтру заявок нет'}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
              {issues.length === 0
                ? 'Создайте первое обращение в форме слева.'
                : 'Попробуйте выбрать другой тип или показать все обращения.'}
            </Typography>
            {filter !== 'all' && (
              <Button
                variant="outlined"
                size="small"
                onClick={() => onFilterChange('all')}
              >
                Сбросить фильтр
              </Button>
            )}
          </Box>
        )}

        {!loading && !error && filtered.length > 0 && (
          <Stack spacing={1.25}>
            {filtered.map((issue) => {
              const typeStyle = ISSUE_TYPE_STYLES[issue.type] || ISSUE_TYPE_STYLES['needs-triage'];
              const isNew = highlightedNumber === issue.number;
              return (
                <Card
                  key={issue.number}
                  sx={{
                    borderColor: isNew ? '#22c55e' : 'divider',
                    bgcolor: isNew ? '#f0fdf4' : 'background.paper',
                    transition: 'border-color 0.15s',
                    '&:hover': { borderColor: '#93c5fd' },
                  }}
                >
                  <CardActionArea
                    onClick={() => onSelectIssue(issue)}
                    sx={{ p: 1.75 }}
                    aria-label={`Открыть детали заявки #${issue.number}: ${issue.title}`}
                  >
                    <Stack spacing={0.75}>
                      <Stack
                        direction="row"
                        justifyContent="space-between"
                        alignItems="center"
                        spacing={1}
                        flexWrap="wrap"
                      >
                        <Typography
                          variant="body2"
                          color="text.secondary"
                          sx={{ fontFamily: 'monospace', fontWeight: 600 }}
                        >
                          #{issue.number} · {issue.state}
                        </Typography>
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
                      <Typography variant="body1" fontWeight={600}>
                        {issue.title}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Автор: {issue.author} · Нажмите, чтобы открыть детали
                      </Typography>
                    </Stack>
                  </CardActionArea>
                </Card>
              );
            })}
          </Stack>
        )}
      </CardContent>
    </Card>
  );
}
