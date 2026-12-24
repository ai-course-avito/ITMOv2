import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CssBaseline, ThemeProvider } from '@mui/material';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';
import { appTheme } from './theme';
import type { IssueItem } from './types';

const SAMPLE_ISSUES: IssueItem[] = [
  {
    number: 11,
    title: 'shipping_cost() возвращает float вместо int',
    body: 'При express=True умножение на 1.5 даёт float.',
    state: 'open',
    type: 'bug',
    labels: ['bug'],
    author: 'GooseBananovy',
    url: 'https://github.com/GooseBananovy/n8n-review-lab/issues/11',
    createdAt: '2026-12-21T06:14:10Z',
  },
  {
    number: 10,
    title: 'что-то сломалось',
    body: '',
    state: 'open',
    type: 'needs-triage',
    labels: ['needs-triage'],
    author: 'GooseBananovy',
    url: 'https://github.com/GooseBananovy/n8n-review-lab/issues/10',
    createdAt: '2026-12-21T04:52:20Z',
  },
  {
    number: 8,
    title: 'Добавить фиксированные промокоды',
    body: 'Нужны промокоды на фиксированную сумму скидки.',
    state: 'open',
    type: 'feature',
    labels: ['feature'],
    author: 'GooseBananovy',
    url: 'https://github.com/GooseBananovy/n8n-review-lab/issues/8',
    createdAt: '2026-12-21T04:52:15Z',
  },
];

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function renderApp() {
  return render(
    <ThemeProvider theme={appTheme}>
      <CssBaseline />
      <App />
    </ThemeProvider>,
  );
}

describe('AI Issue Triage Portal', () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('показывает состояние загрузки, затем список обращений и поддерживает фильтрацию по типам', async () => {
    let resolveList!: (res: Response) => void;
    fetchMock.mockReturnValueOnce(
      new Promise<Response>((resolve) => {
        resolveList = resolve;
      }),
    );

    renderApp();

    // Состояние загрузки
    expect(screen.getByText(/Загрузка обращений/i)).toBeInTheDocument();

    // Сервер вернул список
    resolveList(jsonResponse({ items: SAMPLE_ISSUES }));

    expect(
      await screen.findByText('shipping_cost() возвращает float вместо int'),
    ).toBeInTheDocument();
    expect(screen.getByText('что-то сломалось')).toBeInTheDocument();
    expect(screen.getByText('Добавить фиксированные промокоды')).toBeInTheDocument();

    // Фильтрация через MUI Tabs
    const user = userEvent.setup();
    await user.click(screen.getByRole('tab', { name: /needs-triage \(1\)/i }));
    expect(screen.getByText('что-то сломалось')).toBeInTheDocument();
    expect(
      screen.queryByText('shipping_cost() возвращает float вместо int'),
    ).not.toBeInTheDocument();

    // Фильтр без записей показывает empty-state с кнопкой сброса
    await user.click(screen.getByRole('tab', { name: /task \(0\)/i }));
    expect(screen.getByText(/По выбранному фильтру заявок нет/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Сбросить фильтр/i }));
    expect(
      screen.getByText('shipping_cost() возвращает float вместо int'),
    ).toBeInTheDocument();
  });

  it('показывает пустое состояние, если API вернул пустой список', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ items: [] }));

    renderApp();

    expect(await screen.findByText(/Заявок пока нет/i)).toBeInTheDocument();
  });

  it('показывает ошибку загрузки списка и позволяет успешно повторить запрос', async () => {
    fetchMock
      .mockResolvedValueOnce(
        jsonResponse({ error: 'GitHub API временно недоступен' }, 502),
      )
      .mockResolvedValueOnce(jsonResponse({ items: SAMPLE_ISSUES }));

    renderApp();

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(/GitHub API временно недоступен/i);

    const user = userEvent.setup();
    await user.click(within(alert).getByRole('button', { name: /Повторить/i }));

    expect(
      await screen.findByText('shipping_cost() возвращает float вместо int'),
    ).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('открывает и закрывает диалог деталей заявки (кнопкой и клавишей Escape)', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ items: SAMPLE_ISSUES }));

    renderApp();
    const user = userEvent.setup();

    const cardBtn = await screen.findByRole('button', {
      name: /Открыть детали заявки #11/i,
    });
    await user.click(cardBtn);

    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveTextContent('#11 · shipping_cost() возвращает float вместо int');
    expect(dialog).toHaveTextContent('При express=True умножение на 1.5 даёт float.');
    expect(within(dialog).getByRole('link', { name: /Открыть на GitHub/i })).toHaveAttribute(
      'href',
      'https://github.com/GooseBananovy/n8n-review-lab/issues/11',
    );

    // Закрытие кнопкой
    await user.click(within(dialog).getByRole('button', { name: /Закрыть/i }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    // Открытие второй карточки (needs-triage) и закрытие клавишей Escape
    await user.click(
      screen.getByRole('button', { name: /Открыть детали заявки #10/i }),
    );
    const secondDialog = await screen.findByRole('dialog');
    expect(secondDialog).toHaveTextContent(/Описание не указано/i);
    expect(secondDialog).toHaveTextContent(/требуется ручной разбор/i);

    await user.keyboard('{Escape}');
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  it('валидирует обязательный заголовок и длину ввода, не отправляя запрос при ошибках', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ items: [] }));
    renderApp();
    await screen.findByText(/Заявок пока нет/i);

    const user = userEvent.setup();
    const submitBtn = screen.getByRole('button', { name: /Отправить заявку/i });
    const titleInput = screen.getByLabelText(/Заголовок обращения/i);

    // 1. Пустая форма
    await user.click(submitBtn);
    expect(screen.getByText(/Введите заголовок обращения/i)).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(1); // только начальный GET

    // 2. Слишком короткий заголовок (< 3 символов)
    await user.type(titleInput, 'ab');
    await user.click(submitBtn);
    expect(
      screen.getByText(/Заголовок должен содержать минимум 3 символа/i),
    ).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(1);

    // 3. Слишком длинный заголовок (> 140 символов)
    await user.clear(titleInput);
    fireEvent.change(titleInput, { target: { value: 'x'.repeat(141) } });
    await user.click(submitBtn);
    expect(
      screen.getByText(/Заголовок не должен превышать 140 символов/i),
    ).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('исключает повторную отправку при двойном клике и повторном Enter во время ожидания', async () => {
    let resolvePost!: (res: Response) => void;
    fetchMock.mockImplementation((input, init) => {
      if (input === '/api/issues') {
        return Promise.resolve(jsonResponse({ items: [] }));
      }
      if (input === '/api/triage' && init?.method === 'POST') {
        return new Promise<Response>((resolve) => {
          resolvePost = resolve;
        });
      }
      return Promise.reject(new Error(`Unexpected fetch: ${String(input)}`));
    });

    renderApp();
    await screen.findByText(/Заявок пока нет/i);

    const user = userEvent.setup();
    const titleInput = screen.getByLabelText(/Заголовок обращения/i);
    await user.type(titleInput, 'Падает расчёт скидки на пустой корзине');

    const submitBtn = screen.getByRole('button', { name: /Отправить заявку/i });
    const form = submitBtn.closest('form')!;

    // Первый клик запускает отправку
    await user.click(submitBtn);
    expect(submitBtn).toBeDisabled();
    expect(submitBtn).toHaveTextContent(/Классификация и создание Issue/i);

    // Повторные попытки во время ожидания: клик, Enter, прямой submit формы
    fireEvent.click(submitBtn);
    fireEvent.keyDown(titleInput, { key: 'Enter', code: 'Enter' });
    fireEvent.submit(form);
    fireEvent.submit(form);

    const postCalls = fetchMock.mock.calls.filter(
      ([url, init]) => url === '/api/triage' && init?.method === 'POST',
    );
    expect(postCalls).toHaveLength(1);

    // Завершаем запрос
    resolvePost(
      jsonResponse(
        {
          issue: {
            number: 42,
            title: 'Падает расчёт скидки на пустой корзине',
            body: '',
            state: 'open',
            type: 'bug',
            confidence: 0.94,
            needsTriage: false,
            labels: ['bug'],
            author: 'GooseBananovy',
            url: 'https://github.com/GooseBananovy/n8n-review-lab/issues/42',
            createdAt: '2026-12-24T06:00:00Z',
          },
        },
        201,
      ),
    );

    expect(
      await screen.findByText(/Заявка #42 создана и классифицирована/i),
    ).toBeInTheDocument();
    expect(submitBtn).not.toBeDisabled();
  });

  it('сохраняет введённые данные при ошибке отправки и позволяет повторить попытку', async () => {
    let postAttempt = 0;
    fetchMock.mockImplementation((input, init) => {
      if (input === '/api/issues') {
        return Promise.resolve(jsonResponse({ items: [] }));
      }
      if (input === '/api/triage' && init?.method === 'POST') {
        postAttempt += 1;
        if (postAttempt === 1) {
          return Promise.resolve(
            jsonResponse({ error: 'LLM временно не отвечает' }, 503),
          );
        }
        return Promise.resolve(
          jsonResponse(
            {
              issue: {
                number: 43,
                title: 'Добавить экспорт корзины в JSON',
                body: 'Нужен метод to_json().',
                state: 'open',
                type: 'feature',
                confidence: 0.91,
                needsTriage: false,
                labels: ['feature'],
                author: 'GooseBananovy',
                url: 'https://github.com/GooseBananovy/n8n-review-lab/issues/43',
                createdAt: '2026-12-24T06:01:00Z',
              },
            },
            201,
          ),
        );
      }
      return Promise.reject(new Error('Unexpected call'));
    });

    renderApp();
    await screen.findByText(/Заявок пока нет/i);

    const user = userEvent.setup();
    const titleInput = screen.getByLabelText(/Заголовок обращения/i);
    const bodyInput = screen.getByLabelText(/Подробное описание/i);
    await user.type(titleInput, 'Добавить экспорт корзины в JSON');
    await user.type(bodyInput, 'Нужен метод to_json().');
    await user.click(screen.getByRole('button', { name: /Отправить заявку/i }));

    // Ошибка показана, данные пользователя сохранены
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(/LLM временно не отвечает/i);
    expect(titleInput).toHaveValue('Добавить экспорт корзины в JSON');
    expect(bodyInput).toHaveValue('Нужен метод to_json().');

    // Повторная отправка через кнопку в алерте
    await user.click(within(alert).getByRole('button', { name: /Повторить/i }));
    expect(
      await screen.findByText(/Заявка #43 создана и классифицирована/i),
    ).toBeInTheDocument();
    expect(titleInput).toHaveValue('');
  });

  it('проходит полный сквозной сценарий от ввода с клавиатуры до карточки в списке и диалога деталей', async () => {
    fetchMock.mockImplementation((input, init) => {
      if (input === '/api/issues') {
        return Promise.resolve(jsonResponse({ items: SAMPLE_ISSUES }));
      }
      if (input === '/api/triage' && init?.method === 'POST') {
        const parsed = JSON.parse(String(init.body));
        return Promise.resolve(
          jsonResponse(
            {
              issue: {
                number: 50,
                title: parsed.title,
                body: parsed.body,
                state: 'open',
                type: 'bug',
                confidence: 0.96,
                needsTriage: false,
                labels: ['bug'],
                author: 'GooseBananovy',
                url: 'https://github.com/GooseBananovy/n8n-review-lab/issues/50',
                createdAt: '2026-12-24T06:05:00Z',
              },
            },
            201,
          ),
        );
      }
      return Promise.reject(new Error('Unexpected call'));
    });

    renderApp();
    await screen.findByText('shipping_cost() возвращает float вместо int');

    const user = userEvent.setup();
    const titleInput = screen.getByLabelText(/Заголовок обращения/i);
    const bodyInput = screen.getByLabelText(/Подробное описание/i);

    await user.type(bodyInput, 'При quantity=0 корзина не бросает ValueError.');
    await user.type(titleInput, 'Cart.add принимает нулевое количество{Enter}');

    // 1. Баннер успеха с типом и confidence
    const statusBanner = await screen.findByRole('status');
    expect(statusBanner).toHaveTextContent(/Заявка #50 создана и классифицирована/i);
    expect(statusBanner).toHaveTextContent(/0\.96/);

    // 2. Новая карточка появилась в списке
    const newCardBtn = screen.getByRole('button', {
      name: /Открыть детали заявки #50: Cart\.add принимает нулевое количество/i,
    });
    expect(newCardBtn).toBeInTheDocument();

    // 3. Открываем диалог деталей и проверяем описание и ссылку на GitHub
    await user.click(newCardBtn);
    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveTextContent('При quantity=0 корзина не бросает ValueError.');
    expect(within(dialog).getByRole('link', { name: /Открыть на GitHub/i })).toHaveAttribute(
      'href',
      'https://github.com/GooseBananovy/n8n-review-lab/issues/50',
    );
  });
});
