// GET /api/tasks?status=all|pending|completed → 200 Task[] (newest first, own tasks only)
// POST /api/tasks { title, description?, priority } → 201 Task
// No session → 401. The owner always comes from the session, never the body.
import { getCurrentUser } from "@/lib/auth";
import { createTask, listTasks } from "@/lib/tasks-store";
import {
  errorResponse,
  parseCreateTaskBody,
  parseStatusFilter,
  readJsonObject,
  serverErrorResponse,
  unauthorizedResponse,
} from "@/lib/validation";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return unauthorizedResponse();

  const status = parseStatusFilter(new URL(request.url).searchParams.get("status"));
  if (!status.ok) {
    return errorResponse(status.error, 400);
  }

  try {
    return Response.json(await listTasks(user.id, status.value));
  } catch {
    return serverErrorResponse();
  }
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return unauthorizedResponse();

  const body = await readJsonObject(request);
  if (!body.ok) {
    return errorResponse(body.error, 400);
  }

  const input = parseCreateTaskBody(body.value);
  if (!input.ok) {
    return errorResponse(input.error, 400);
  }

  try {
    const task = await createTask(user.id, input.value);
    return Response.json(task, {
      status: 201,
      headers: { Location: `/api/tasks/${encodeURIComponent(task.id)}` },
    });
  } catch {
    return serverErrorResponse();
  }
}
