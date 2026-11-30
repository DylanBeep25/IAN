import Task from "./task.model.js";
import ExcelJS from 'exceljs';

const ALLOWED_TYPES = ['PROJECT', 'DAILY_TASK', 'MEETING'];
const ALLOWED_STATUSES = ['IN_PROGRESS', 'COMPLETED', 'BLOCKED', 'DONE_TODAY'];

const sanitizeExcelCell = (value) => {
    if (value === null || value === undefined) return '';
    const str = String(value);
    if (/^[=+\-@\t\r]/.test(str)) {
        return `'${str}`;
    }
    return str;
};

export const createTask = async (req, res) => {
    try {
        const userId = req.user.uid;
        const { type, projectName, title, status, progressPercentage, timeSpentMinutes, dueDate, comments, isTemplate } = req.body || {};

        if (typeof type !== 'string' || !ALLOWED_TYPES.includes(type)) {
            return res.status(400).json({ success: false, message: 'Tipo de actividad inválido' });
        }

        if (typeof title !== 'string' || !title.trim()) {
            return res.status(400).json({ success: false, message: 'El título es obligatorio' });
        }

        if (status !== undefined && (typeof status !== 'string' || !ALLOWED_STATUSES.includes(status))) {
            return res.status(400).json({ success: false, message: 'Estado inválido' });
        }

        const newTask = new Task({
            user: userId,
            type,
            projectName: type === 'PROJECT' && typeof projectName === 'string' ? projectName.trim() : undefined,
            title: title.trim(),
            status: status || (type === 'DAILY_TASK' || type === 'MEETING' ? 'DONE_TODAY' : 'IN_PROGRESS'),
            progressPercentage: type === 'PROJECT' ? (Number(progressPercentage) || 0) : 100,
            timeSpentMinutes: Number(timeSpentMinutes) || 0,
            dueDate: dueDate || undefined,
            comments: typeof comments === 'string' ? comments.trim() : '',
            isTemplate: Boolean(isTemplate)
        });

        await newTask.save();

        return res.status(201).json({
            success: true,
            message: 'Registro creado exitosamente',
            task: newTask
        });
    } catch (error) {
        console.error('Error al crear el registro:', error);
        return res.status(500).json({
            success: false,
            message: 'Error al crear el registro'
        });
    }
};

export const getTasks = async (req, res) => {
    try {
        const { uid, role } = req.user;
        const { type, status, activeProjects } = req.query;

        const filter = {};

        if (role !== 'FULL ADMIN') {
            filter.user = uid;
        }

        if (activeProjects === 'true') {
            filter.type = 'PROJECT';
            filter.status = { $ne: 'COMPLETED' };
        } else {
            if (typeof type === 'string' && ALLOWED_TYPES.includes(type)) {
                filter.type = type;
            }
            if (typeof status === 'string' && ALLOWED_STATUSES.includes(status)) {
                filter.status = status;
            }
        }

        const tasks = await Task.find(filter)
            .populate('user', 'name surname email role')
            .sort({ updatedAt: -1 });

        return res.status(200).json({
            success: true,
            total: tasks.length,
            tasks
        });
    } catch (error) {
        console.error('Error al obtener los registros:', error);
        return res.status(500).json({
            success: false,
            message: 'Error al obtener los registros'
        });
    }
};

export const getWeeklySummary = async (req, res) => {
    try {
        const now = new Date();
        const diffToMonday = now.getDay() === 0 ? -6 : 1 - now.getDay();
        const startOfWeek = new Date(now);
        startOfWeek.setDate(now.getDate() + diffToMonday);
        startOfWeek.setHours(0, 0, 0, 0);

        const endOfWeek = new Date(startOfWeek);
        endOfWeek.setDate(endOfWeek.getDate() + 6);
        endOfWeek.setHours(23, 59, 59, 999);

        const summary = await Task.aggregate([
            {
                $match: {
                    createdAt: { $gte: startOfWeek, $lte: endOfWeek }
                }
            },
            {
                $group: {
                    _id: "$user",
                    totalTasks: { $sum: 1 },
                    totalTimeSpentMinutes: { $sum: "$timeSpentMinutes" },
                    projectsCount: {
                        $sum: { $cond: [{ $eq: ["$type", "PROJECT"] }, 1, 0] }
                    },
                    dailyTasksCount: {
                        $sum: { $cond: [{ $eq: ["$type", "DAILY_TASK"] }, 1, 0] }
                    },
                    meetingsCount: {
                        $sum: { $cond: [{ $eq: ["$type", "MEETING"] }, 1, 0] }
                    }
                }
            },
            {
                $lookup: {
                    from: "users",
                    localField: "_id",
                    foreignField: "_id",
                    as: "userInfo"
                }
            },
            { $unwind: "$userInfo" },
            {
                $project: {
                    _id: 1,
                    collaborator: { $concat: ["$userInfo.name", " ", "$userInfo.surname"] },
                    email: "$userInfo.email",
                    totalTasks: 1,
                    totalHoursSpent: { $round: [{ $divide: ["$totalTimeSpentMinutes", 60] }, 2] },
                    projectsCount: 1,
                    dailyTasksCount: 1,
                    meetingsCount: 1
                }
            }
        ]);

        return res.status(200).json({
            success: true,
            period: { startOfWeek, endOfWeek },
            summary
        });
    } catch (error) {
        console.error('Error al generar el resumen semanal:', error);
        return res.status(500).json({
            success: false,
            message: 'Error al generar el resumen semanal'
        });
    }
};

export const getUserTemplates = async (req, res) => {
    try {
        const templates = await Task.find({ user: req.user.uid, isTemplate: true })
            .select('title type projectName timeSpentMinutes comments');

        return res.status(200).json({
            success: true,
            templates
        });
    } catch (error) {
        console.error('Error al obtener plantillas:', error);
        return res.status(500).json({
            success: false,
            message: 'Error al obtener plantillas'
        });
    }
};

export const exportTasksToExcel = async (req, res) => {
    try {
        const { uid, role } = req.user;
        const filter = {};

        if (role !== 'FULL ADMIN') filter.user = uid;

        const tasks = await Task.find(filter)
            .populate('user', 'name surname')
            .sort({ createdAt: -1 });

        const workbook = new ExcelJS.Workbook();
        const worksheet = workbook.addWorksheet('Reporte de Trabajo');

        worksheet.columns = [
            { header: 'Colaborador', key: 'collaborator', width: 25 },
            { header: 'Tipo', key: 'type', width: 15 },
            { header: 'Proyecto / Tarea', key: 'title', width: 35 },
            { header: 'Estado', key: 'status', width: 15 },
            { header: '% Avance', key: 'progress', width: 12 },
            { header: 'Tiempo (Min)', key: 'timeSpent', width: 15 },
            { header: 'Fecha Entrega', key: 'dueDate', width: 15 },
            { header: 'Comentarios', key: 'comments', width: 40 }
        ];

        tasks.forEach((task) => {
            const collaboratorName = task.user
                ? `${task.user.name || ''} ${task.user.surname || ''}`.trim()
                : 'Usuario eliminado';
            const rawTitle = task.type === 'PROJECT'
                ? `[${task.projectName || ''}] ${task.title}`
                : task.title;

            worksheet.addRow({
                collaborator: sanitizeExcelCell(collaboratorName),
                type: sanitizeExcelCell(task.type),
                title: sanitizeExcelCell(rawTitle),
                status: sanitizeExcelCell(task.status),
                progress: task.type === 'PROJECT' ? `${task.progressPercentage}%` : 'N/A',
                timeSpent: Number(task.timeSpentMinutes ?? task.timespend ?? 0),
                dueDate: task.dueDate ? new Date(task.dueDate).toISOString().split('T')[0] : 'N/A',
                comments: sanitizeExcelCell(task.comments || '')
            });
        });

        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.setHeader('Content-Disposition', 'attachment; filename=Reporte_Actividades_IAN.xlsx');

        await workbook.xlsx.write(res);
        return res.status(200).end();
    } catch (error) {
        console.error('Error al generar reporte en Excel:', error);
        return res.status(500).json({
            success: false,
            message: 'Error al generar reporte en Excel'
        });
    }
};

export const updateTask = async (req, res) => {
    try {
        const { id } = req.params;
        const { uid, role } = req.user;

        const task = await Task.findById(id);

        if (!task) {
            return res.status(404).json({
                success: false,
                message: 'Registro no encontrado'
            });
        }

        if (task.user.toString() !== uid.toString() && role !== 'FULL ADMIN') {
            return res.status(403).json({
                success: false,
                message: 'No tienes permisos para modificar este registro'
            });
        }

        const body = req.body || {};
        const allowedUpdates = {};

        if (body.type !== undefined) {
            if (typeof body.type !== 'string' || !ALLOWED_TYPES.includes(body.type)) {
                return res.status(400).json({ success: false, message: 'Tipo de actividad inválido' });
            }
            allowedUpdates.type = body.type;
        }

        if (body.projectName !== undefined) {
            if (typeof body.projectName !== 'string') {
                return res.status(400).json({ success: false, message: 'Nombre de proyecto inválido' });
            }
            allowedUpdates.projectName = body.projectName.trim();
        }

        if (body.title !== undefined) {
            if (typeof body.title !== 'string' || !body.title.trim()) {
                return res.status(400).json({ success: false, message: 'Título inválido' });
            }
            allowedUpdates.title = body.title.trim();
        }

        if (body.status !== undefined) {
            if (typeof body.status !== 'string' || !ALLOWED_STATUSES.includes(body.status)) {
                return res.status(400).json({ success: false, message: 'Estado inválido' });
            }
            allowedUpdates.status = body.status;
        }

        if (body.progressPercentage !== undefined) {
            const pct = Number(body.progressPercentage);
            if (Number.isNaN(pct) || pct < 0 || pct > 100) {
                return res.status(400).json({ success: false, message: 'El porcentaje de avance debe estar entre 0 y 100' });
            }
            allowedUpdates.progressPercentage = pct;
        }

        if (body.timeSpentMinutes !== undefined) {
            const mins = Number(body.timeSpentMinutes);
            if (Number.isNaN(mins) || mins < 0) {
                return res.status(400).json({ success: false, message: 'El tiempo invertido debe ser un número positivo' });
            }
            allowedUpdates.timeSpentMinutes = mins;
        }

        if (body.dueDate !== undefined) {
            allowedUpdates.dueDate = body.dueDate || null;
        }

        if (body.comments !== undefined) {
            if (typeof body.comments !== 'string') {
                return res.status(400).json({ success: false, message: 'Comentarios inválidos' });
            }
            allowedUpdates.comments = body.comments.trim();
        }

        if (body.isTemplate !== undefined) {
            allowedUpdates.isTemplate = Boolean(body.isTemplate);
        }

        const effectiveType = allowedUpdates.type || task.type;
        if (allowedUpdates.status === 'COMPLETED' && effectiveType === 'PROJECT') {
            allowedUpdates.progressPercentage = 100;
        }

        if (Object.keys(allowedUpdates).length === 0) {
            return res.status(400).json({
                success: false,
                message: 'No se proporcionaron campos válidos para actualizar'
            });
        }

        const updatedTask = await Task.findByIdAndUpdate(
            id,
            { $set: allowedUpdates },
            { new: true, runValidators: true }
        );

        return res.status(200).json({
            success: true,
            message: 'Registro actualizado correctamente',
            task: updatedTask
        });
    } catch (error) {
        console.error('Error al actualizar el registro:', error);
        return res.status(500).json({
            success: false,
            message: 'Error al actualizar el registro'
        });
    }
};

export const deleteTask = async (req, res) => {
    try {
        const { id } = req.params;
        const { uid, role } = req.user;

        const task = await Task.findById(id);

        if (!task) {
            return res.status(404).json({
                success: false,
                message: 'Registro no encontrado'
            });
        }

        if (task.user.toString() !== uid.toString() && role !== 'FULL ADMIN') {
            return res.status(403).json({
                success: false,
                message: 'No tienes permisos para eliminar este registro'
            });
        }

        await Task.findByIdAndDelete(id);

        return res.status(200).json({
            success: true,
            message: 'Registro eliminado correctamente'
        });
    } catch (error) {
        console.error('Error al eliminar el registro:', error);
        return res.status(500).json({
            success: false,
            message: 'Error al eliminar el registro'
        });
    }
};
