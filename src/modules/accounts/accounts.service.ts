import AppError from "../../shared/errors/app-error";
import accountsRepository from "./accounts.repository";

async function getBalance(userId: string) {
    const existAccount = await accountsRepository.findAccountByUserId(userId);

    if (!existAccount) throw new AppError("No hay ninguna cuenta asociada a este usuario", 404);

    return {
        currency: existAccount.currency,
        accountBalance: Number(existAccount.balance)
    }
}

export default {
    getBalance
}