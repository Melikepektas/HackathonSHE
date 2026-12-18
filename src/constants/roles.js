// The two account types in GreenBite and the routes that belong to each.
export const ROLES = {
  student: {
    id: 'student',
    label: 'Student',
    loginPath: '/student/login',
    signupPath: '/student/signup',
  },
  restaurant: {
    id: 'restaurant',
    label: 'Restaurant',
    loginPath: '/restaurant/login',
    signupPath: '/restaurant/signup',
  },
}

export const ROLE_LIST = Object.values(ROLES)
