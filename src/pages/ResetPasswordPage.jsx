import ResetPasswordForm from '../components/ResetPasswordForm.jsx'

export default function ResetPasswordPage() {
  return (
    <div className="min-h-screen bg-[#FAFAFA] flex flex-col items-center justify-center px-4 py-12 sm:px-6 lg:px-8">
      {/* Logo / Brand */}
      <div className="mb-8 text-center">
        <div className="mx-auto w-12 h-12 bg-primary-500 rounded-xl flex items-center justify-center mb-4">
          <svg className="w-7 h-7 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
        </div>
        <h1 className="text-[40px] font-bold tracking-tight text-[#18181B]">
          Set new password
        </h1>
        <p className="mt-2 text-base text-gray-500">
          Choose a strong password for your account
        </p>
      </div>

      {/* Form */}
      <div className="w-full max-w-[400px]">
        <ResetPasswordForm />
      </div>
    </div>
  )
}
