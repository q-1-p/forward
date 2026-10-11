import type {
  DailySection,
  Routine,
  RoutineFrequency,
  Section,
  Task,
} from "@task/domain";

export type RoutineInput = {
  name: string;
  estimatedMinutes: number;
  scheduledStartTime: string;
  frequency: RoutineFrequency;
  enabled: boolean;
};

export type TaskSuggestion = {
  title: string;
  estimatedMinutes: number;
  sectionTime: string;
  // 無効ルーチン由来ならそのid。過去タスク由来（未ルーチン化）はnull
  routineId: Routine["id"] | null;
};

export type ApiClient = ReturnType<typeof createApiClient>;

export type ApiClientOptions = {
  getToken?: () => string | null;
  onUnauthorized?: () => void;
};

type Request = <T>(
  path: string,
  init?: { method: string; body?: unknown },
) => Promise<T>;

const createRequest =
  (baseUrl: string, options?: ApiClientOptions): Request =>
  async <T>(path: string, init?: { method: string; body?: unknown }) => {
    const token = options?.getToken?.() ?? null;
    const headers: Record<string, string> = {};
    if (init?.body !== undefined) headers["Content-Type"] = "application/json";
    if (token !== null) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(`${baseUrl}${path}`, {
      method: init?.method,
      headers,
      body: init?.body === undefined ? undefined : JSON.stringify(init.body),
    });
    if (res.status === 401 && token !== null) options?.onUnauthorized?.();
    if (!res.ok) {
      throw new Error(`${init?.method ?? "GET"} ${path} failed: ${res.status}`);
    }
    return res.status === 204 ? (undefined as T) : res.json();
  };

const sectionEndpoints = (request: Request) =>
  ({
    getSections: () => request<Section[]>("/sections"),

    createSection: (input: { name: string; time: string }) =>
      request<Section>("/sections", { method: "POST", body: input }),

    updateSection: (
      sectionTime: Section["time"],
      changes: Partial<{ name: string; time: string }>,
    ) =>
      request<Section>(`/sections/${encodeURIComponent(sectionTime)}`, {
        method: "PATCH",
        body: changes,
      }),

    deleteSection: (sectionTime: Section["time"]) =>
      request<void>(`/sections/${encodeURIComponent(sectionTime)}`, {
        method: "DELETE",
      }),

    getDailySections: (date: string) =>
      request<DailySection[]>(`/daily-sections?date=${date}`),

    reorderTasks: (
      dailySectionId: DailySection["id"],
      taskIds: readonly Task["id"][],
    ) =>
      request<void>(`/daily-sections/${dailySectionId}/tasks/reorder`, {
        method: "PUT",
        body: { taskIds },
      }),
  }) as const;

const taskEndpoints = (request: Request) =>
  ({
    getTasks: (date: string) => request<Task[]>(`/tasks?date=${date}`),

    getTaskSuggestions: (query: string) =>
      request<TaskSuggestion[]>(
        `/tasks/suggestions?q=${encodeURIComponent(query)}`,
      ),

    createTask: (input: {
      title: string;
      estimatedMinutes: number;
      dailySectionId: DailySection["id"];
      order?: number;
      routineId?: Routine["id"] | null;
    }) => request<Task>("/tasks", { method: "POST", body: input }),

    updateTask: (
      taskId: Task["id"],
      changes: Partial<{
        title: string;
        estimatedMinutes: number;
        dailySectionId: DailySection["id"];
        order: number;
        isIrregular: boolean | null;
        startedAt: string | null;
        finishedAt: string | null;
      }>,
    ) => request<Task>(`/tasks/${taskId}`, { method: "PATCH", body: changes }),

    // タスクを別の日付へ移す。移動先のdaily_sectionの解決はAPI側に任せる
    // （画面は表示中の日付のセクションしか持っていないため）
    moveTaskToDate: (taskId: Task["id"], date: string) =>
      request<Task>(`/tasks/${taskId}/date`, {
        method: "PUT",
        body: { date },
      }),

    startTask: (taskId: Task["id"]) =>
      request<Task>(`/tasks/${taskId}/start`, { method: "POST" }),

    finishTask: (
      taskId: Task["id"],
      body?: { finishedAt?: string; isIrregular?: boolean | null },
    ) =>
      request<Task>(`/tasks/${taskId}/finish`, {
        method: "POST",
        body: body ?? {},
      }),

    deleteTask: (taskId: Task["id"]) =>
      request<void>(`/tasks/${taskId}`, { method: "DELETE" }),

    convertTaskToRoutine: (
      taskId: Task["id"],
      input: {
        name: string;
        estimatedMinutes: number;
        scheduledStartTime: string;
        frequency: RoutineFrequency;
        enabled?: boolean;
      },
    ) =>
      request<{ routine: Routine; task: Task }>(
        `/tasks/${taskId}/convert-to-routine`,
        { method: "POST", body: input },
      ),
  }) as const;

const routineEndpoints = (request: Request) =>
  ({
    getRoutines: () => request<Routine[]>("/routines"),

    createRoutine: (input: RoutineInput) =>
      request<Routine>("/routines", { method: "POST", body: input }),

    // todayは名前変更を未来のタスクへ波及させる基準日。端末のローカルタイムゾーンの日付を渡す
    updateRoutine: (
      routineId: Routine["id"],
      changes: Partial<RoutineInput>,
      today: string,
    ) =>
      request<Routine>(`/routines/${routineId}?today=${today}`, {
        method: "PATCH",
        body: changes,
      }),

    deleteRoutine: (routineId: Routine["id"]) =>
      request<void>(`/routines/${routineId}`, { method: "DELETE" }),

    getRoutineStats: (routineId: Routine["id"]) =>
      request<{ averageMinutes: number | null; irregularRate: number | null }>(
        `/routines/${routineId}/stats`,
      ),
  }) as const;

export const createApiClient = (
  baseUrl: string,
  options?: ApiClientOptions,
) => {
  const request = createRequest(baseUrl, options);
  return {
    login: (password: string) =>
      request<{ token: string }>("/auth/login", {
        method: "POST",
        body: { password },
      }),
    ...sectionEndpoints(request),
    ...taskEndpoints(request),
    ...routineEndpoints(request),
  };
};
