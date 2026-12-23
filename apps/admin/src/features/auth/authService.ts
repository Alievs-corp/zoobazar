import apiClient from '@/services/apiClient'
import { AUTH } from '@/services/endpoints'
import type { AuthSession } from '@/types/api'

export const authService = {
  async requestOtp(phone: string): Promise<void> {
    await apiClient.post(AUTH.otpRequest, { phone })
  },
  async verifyOtp(phone: string, code: string): Promise<AuthSession> {
    const response = await apiClient.post<AuthSession>(AUTH.otpVerify, { phone, code })
    return response.data
  },
  async loginWithPassword(email: string, password: string): Promise<AuthSession> {
    const response = await apiClient.post<AuthSession>(AUTH.login, { email, password })
    return response.data
  },
  async logout(refreshToken: string): Promise<void> {
    await apiClient.post(AUTH.logout, { refreshToken })
  },
}
