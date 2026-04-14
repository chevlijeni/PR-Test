import { WorkplaceDTO } from "../modules/workplaces/workplaces.schemas";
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
        const [workplaces, shifts] = await Promise.all([
            fetchAll<WorkplaceDTO>("http://localhost:3000/workplaces"),
            fetchAll<ShiftDTO>("http://localhost:3000/shifts"),
        ]);

        // Active workplaces are status === 0
        const activeWorkplaces = new Map<number, { name: string; shifts: number }>();
        for (const wp of workplaces) {
            if (wp.status === 0) {
                activeWorkplaces.set(wp.id, { name: wp.name, shifts: 0 });
            }
        }

        for (const shift of shifts) {
            // Completed shift: not cancelled and has a worker.
            if (shift.workerId !== null && shift.cancelledAt === null) {
                const wp = activeWorkplaces.get(shift.workplaceId);
                if (wp) {
                    wp.shifts++;
                }
            }
        }

        const topWorkplaces = Array.from(activeWorkplaces.values())
            .sort((a, b) => b.shifts - a.shifts || a.name.localeCompare(b.name))
            .slice(0, 3);

        console.log(JSON.stringify(topWorkplaces, null, 2));
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}

main();
