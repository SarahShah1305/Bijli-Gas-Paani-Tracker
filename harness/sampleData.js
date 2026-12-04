import { mockSchedules } from "../src/data/mockSchedules";
import { mockTasks } from "../src/data/mockTasks";

export function loadSampleData() {
  return {
    schedules: mockSchedules.map((schedule) => ({ ...schedule, days: [...schedule.days] })),
    tasks: mockTasks.map((task) => ({ ...task, needs: [...task.needs] })),
  };
}

export default loadSampleData;
