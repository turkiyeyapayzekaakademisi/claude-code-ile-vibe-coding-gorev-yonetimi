import TaskItem from "./TaskItem";
import type { Task, TaskInput } from "@/lib/types";

interface TaskListProps {
  tasks: readonly Task[];
  busyIds: ReadonlySet<string>;
  onToggle: (id: string) => Promise<boolean>;
  onUpdate: (id: string, input: TaskInput) => Promise<boolean>;
  onDeleteRequest: (task: Task) => void;
}

export default function TaskList({
  tasks,
  busyIds,
  onToggle,
  onUpdate,
  onDeleteRequest,
}: TaskListProps) {
  return (
    <ul className="space-y-3">
      {tasks.map((task) => (
        <TaskItem
          key={task.id}
          task={task}
          isBusy={busyIds.has(task.id)}
          onToggle={onToggle}
          onUpdate={onUpdate}
          onDeleteRequest={onDeleteRequest}
        />
      ))}
    </ul>
  );
}
