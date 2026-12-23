class AppError extends Error {
    readonly status: number;

    constructor (message: string, httpCode: number) {
        super(message);
        this.name = "AppError";
        this.status = httpCode;
    }
}

export default AppError;