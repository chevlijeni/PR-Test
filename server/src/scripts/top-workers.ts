import { WorkerDTO } from "../modules/workers/workers.schemas";
import { ShiftDTO } from "../modules/shifts/shifts.schemas";

async function fetchAll<T>(url: string): Promise<T[]> {
    let nextUrl: string | undefined | null = url;
    const allData: T[] = [];
    while (nextUrl) {
        // @ts-ignore
        const res = await fetch(nextUrl);
        if (!res.ok) {
            throw new Error(`HTTP Error: ${res.status}`);
        }
        // @ts-ignore
        const json = await res.json();
        if (json.data && Array.isArray(json.data)) {
            allData.push(...json.data);
        }
        nextUrl = json.links?.next;
    }
    return allData;
}

async function main() {
    try {
        const [workers, shifts] = await Promise.all([
            fetchAll<WorkerDTO>("http://localhost:3000/workers"),
            fetchAll<ShiftDTO>("http://localhost:3000/shifts"),
        ]);

        // Active workers are status === 0
        const activeWorkers = new Map<number, { name: string; shifts: number }>();
        for (const worker of workers) {
            if (worker.status === 0) {
                activeWorkers.set(worker.id, { name: worker.name, shifts: 0 });
            }
        }

        for (const shift of shifts) {
            // Completed shift: not cancelled and has a worker.
            if (shift.workerId !== null && shift.cancelledAt === null) {
                const worker = activeWorkers.get(shift.workerId);
                if (worker) {
                    worker.shifts++;
                }
            }
        }

        const topWorkers = Array.from(activeWorkers.values())
            .sort((a, b) => b.shifts - a.shifts || a.name.localeCompare(b.name))
            .slice(0, 3);

        console.log(JSON.stringify(topWorkers, null, 2));
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}

main();
