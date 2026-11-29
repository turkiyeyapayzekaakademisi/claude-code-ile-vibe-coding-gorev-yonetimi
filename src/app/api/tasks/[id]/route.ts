// PATCH /api/tasks/:id { title?, description?, priority?, completed? } → 200 Task
// DELETE /api/tasks/:id → 204 (no body)
// No session → 401. Missing task OR someone else's task → 404 (existence is not revealed).
import { getCurrentUser } from "@/lib/auth";
import { deleteTask, updateTask } from "@/lib/tasks-store";
import {
  errorResponse,
  parseUpdateTaskBody,
  readJsonObject,
  serverErrorResponse,
  unauthorizedResponse,
} from "@/lib/validation";

const NOT_FOUND_MESSAGE = "Görev bulunamadı.";

export async function PATCH(request: Request, ctx: RouteContext<"/api/tasks/[id]">) {
  const user = await getCurrentUser();
  if (!user) return unauthorizedResponse();

  const { id } = await ctx.params;

  const body = await readJsonObject(request);
  if (!body.ok) {
    return errorResponse(body.error, 400);
  }

  const patch = parseUpdateTaskBody(body.value);
  if (!patch.ok) {
    return errorResponse(patch.error, 400);
  }

  try {
    const task = await updateTask(user.id, id, patch.value);
    if (!task) {
      return errorResponse(NOT_FOUND_MESSAGE, 404);
    }
    return Response.json(task);
  } catch {
    return serverErrorResponse();
  }
}

export async function DELETE(_request: Request, ctx: RouteContext<"/api/tasks/[id]">) {
  const user = await getCurrentUser();
  if (!user) return unauthorizedResponse();

  const { id } = await ctx.params;

  try {
    const deleted = await deleteTask(user.id, id);
    if (!deleted) {
      return errorResponse(NOT_FOUND_MESSAGE, 404);
    }
    return new Response(null, { status: 204 });
  } catch {
    return serverErrorResponse();
  }
}
