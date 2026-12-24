import { useCallback, useEffect, useState } from 'react';
import {
  AppBar,
  Box,
  Chip,
  Container,
  Grid,
  Stack,
  Toolbar,
  Typography,
} from '@mui/material';
import SmartToyIcon from '@mui/icons-material/SmartToy';
import { fetchIssues, submitIssue } from './api';
import { IssueDetailDialog } from './components/IssueDetailDialog';
import { IssueForm } from './components/IssueForm';
import { IssueList, type FilterValue } from './components/IssueList';
import type { CreateIssueRequest, IssueItem } from './types';

export interface AppProps {
  loadIssues?: () => Promise<IssueItem[]>;
  createIssue?: (payload: CreateIssueRequest) => Promise<IssueItem>;
}

export function App({
  loadIssues = fetchIssues,
  createIssue = submitIssue,
}: AppProps) {
  const [issues, setIssues] = useState<IssueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);
  const [filter, setFilter] = useState<FilterValue>('all');
  const [highlightedNumber, setHighlightedNumber] = useState<number | null>(null);
  const [selectedIssue, setSelectedIssue] = useState<IssueItem | null>(null);

  const refreshList = useCallback(async () => {
    setLoading(true);
    setListError(null);
    try {
      const items = await loadIssues();
      setIssues(items);
    } catch (err) {
      setListError(
        err instanceof Error && err.message
          ? err.message
          : 'Не удалось загрузить обращения',
      );
    } finally {
      setLoading(false);
    }
  }, [loadIssues]);

  useEffect(() => {
    void refreshList();
  }, [refreshList]);

  const handleCreated = (issue: IssueItem) => {
    setIssues((prev) => [issue, ...prev.filter((i) => i.number !== issue.number)]);
    setHighlightedNumber(issue.number);
    setFilter('all');
  };

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
      <AppBar
        position="static"
        color="inherit"
        elevation={0}
        sx={{ borderBottom: 1, borderColor: 'divider', bgcolor: 'background.paper' }}
      >
        <Toolbar sx={{ maxWidth: 1152, width: '100%', mx: 'auto', py: 1 }}>
          <Stack direction="row" spacing={1.5} alignItems="center" sx={{ flexGrow: 1 }}>
            <Box
              sx={{
                width: 36,
                height: 36,
                borderRadius: 2,
                bgcolor: 'primary.main',
                color: 'primary.contrastText',
                display: 'grid',
                placeItems: 'center',
              }}
              aria-hidden="true"
            >
              <SmartToyIcon fontSize="small" />
            </Box>
            <Box>
              <Typography variant="h1" component="h1">
                AI Issue Triage Portal
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Автоклассификация обращений через n8n + GitHub Issues
              </Typography>
            </Box>
          </Stack>
          <Chip
            label="GooseBananovy/n8n-review-lab"
            size="small"
            sx={{
              display: { xs: 'none', sm: 'inline-flex' },
              bgcolor: 'primary.light',
              color: 'primary.main',
              fontFamily: 'monospace',
              fontWeight: 600,
            }}
          />
        </Toolbar>
      </AppBar>

      <Container maxWidth="lg" sx={{ py: { xs: 2, md: 3 } }}>
        <Grid container spacing={3} alignItems="flex-start">
          <Grid size={{ xs: 12, md: 5 }}>
            <IssueForm onSubmit={createIssue} onCreated={handleCreated} />
          </Grid>
          <Grid size={{ xs: 12, md: 7 }}>
            <IssueList
              issues={issues}
              loading={loading}
              error={listError}
              filter={filter}
              highlightedNumber={highlightedNumber}
              onFilterChange={setFilter}
              onRefresh={() => void refreshList()}
              onSelectIssue={setSelectedIssue}
            />
          </Grid>
        </Grid>
      </Container>

      <IssueDetailDialog
        issue={selectedIssue}
        onClose={() => setSelectedIssue(null)}
      />
    </Box>
  );
}

export default App;
