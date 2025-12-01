import React, { useEffect, useState } from "react";
import { Badge, badgeVariants } from "../ui/badge";
import { Clock1 } from "lucide-react";
import { Input } from "../ui/input";
import { Button } from "../ui/button";

interface ReminderTaskBlockProps {
  variant?: string;
  markComplete?: (taskId: string) => void;
  setTaskStatus?: (taskId: string) => void;
  taskId: string;
  taskDesc?: string;
  taskTitle: string;
  taskDate: string;
  taskPriority: "low" | "medium" | "high" | "urgent";
  taskStatus: "pending" | "completed" | "in_progress" | "cancelled";
  taskCompleted?: boolean;
}

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

type BadgeVariantsProps = "default" | "secondary" | "destructive" | "outline";

const TaskBlock = ({
  variant,
  markComplete,
  setTaskStatus,
  taskId,
  taskDesc,
  taskTitle,
  taskDate,
  taskPriority,
  taskCompleted,
  taskStatus,
}: ReminderTaskBlockProps) => {
  const [badgeVariant, setBadgeVariant] =
    useState<BadgeVariantsProps>("default");
  const [badgeString, setBadgeString] = useState<string>("");

  const configureDateBadge = (dateStr: string) => {
    const today = new Date(Date.now());
    const taskDate = new Date(dateStr);

    // Reset time components for accurate date comparison
    today.setHours(0, 0, 0, 0);
    taskDate.setHours(0, 0, 0, 0);

    const diffTime = taskDate.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays <= 7) {
      setBadgeVariant("destructive");
      setBadgeString(`in ${diffDays} day${diffDays > 1 ? "s" : ""}`);
    } else if (diffDays > 7 && diffDays <= 15) {
      setBadgeVariant("default");
      setBadgeString(`in ${diffDays} day${diffDays > 1 ? "s" : ""}`);
    } else if (diffDays > 15 && diffDays <= 28) {
      setBadgeVariant("secondary");
      setBadgeString(`in ${diffDays} day${diffDays > 1 ? "s" : ""}`);
    } else {
      setBadgeVariant("secondary");
      setBadgeString(
        taskDate.toLocaleDateString(undefined, {
          year: "numeric",
          month: "short",
          day: "numeric",
        })
      );
    }
  };

  useEffect(() => {
    Promise.resolve().then(() => configureDateBadge(taskDate));
  }, [taskDate]);

  if (variant === "upcoming") {
    return (
      <div className="bg-card shadow-xl h-20 w-full border border-border rounded-lg px-3 py-4 flex gap-2 items-center">
        <div className="Left relative w-[70%] rounded-lg px-1">
          <div className="Title font-semibold text-sm text-foreground">
            {capitalize(taskTitle)}
          </div>
          <div className="Description text-xs text-muted-foreground">
            {taskDesc ? capitalize(taskDesc) : "No Description"}
          </div>
        </div>
        <div className="Right flex justify-end pr-5 relative w-1/3">
          <Badge className="rounded-[6px]" variant={badgeVariant}>
            Due {badgeString}
          </Badge>
        </div>
      </div>
    );
  }

   if (variant === "today") {
      return (
        <div
          className="bg-card shadow-xl border border-border rounded-lg p-4 hover:shadow-md transition-shadow space-y-3"
        >
          <div className="flex items-start gap-3">
            <Input
              type="checkbox"
              onChange={() => markComplete?.(taskId)}
              checked={taskCompleted}
              className="mt-4 w-4 h-4 rounded border-input accent-primary"
            />
            <div className="flex flex-col items-start w-full">
              <h1 className={`${taskCompleted ?  "line-through text-md" : "text-md font-semibold text-primary" }`}>{capitalize(taskTitle)}</h1>
              <div className="relative w-[90%] text-start text-wrap">
                <p className={`${taskCompleted ?  "line-through text-sm" : "text-sm  text-muted-foreground"}`}>{taskDesc ? capitalize(taskDesc) : "No Description"}</p>
              </div>
            </div>
            <div className="flex flex-col gap-3">
              <Badge className="rounded-[6px]" variant={'secondary'}>
                {capitalize(taskPriority)} Priority
              </Badge>
              <div className="flex items-center">
                <Clock1 className="w-4 h-4 mr-1 ml-2 text-muted-foreground"/> 
                <div className="text-sm w-full">{new Date(taskDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
              </div>
            </div>
          </div>
          <div className="flex gap-2">
            <Button className="text-xs w-20 h-8 cursor-pointer bg-secondary text-secondary-foreground rounded-md hover:bg-secondary/80">
              Edit
            </Button>
            <Button
              onTouchMove={() => { console.log("hovering") }}
              onClick={() => { setTaskStatus?.(taskId) }}
              className="text-xs  h-8 cursor-pointer bg-primary text-primary-foreground rounded-md hover:bg-primary/90"
            
            >
              Mark as {taskCompleted ? "Pending" : "Complete"}
            </Button>
          </div>
        </div>
      );
    }
};

export default TaskBlock;
