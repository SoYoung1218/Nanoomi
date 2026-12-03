'use strict';
window.NanumiLoginMemory = {
  enabled(){try{return localStorage.getItem('nanumi-remember-login')==='true';}catch{return false;}},
  email(){try{return this.enabled()?localStorage.getItem('nanumi-login-email')||'':'';}catch{return '';}},
  choose(enabled){try{localStorage.setItem('nanumi-remember-login',String(enabled));if(!enabled)localStorage.removeItem('nanumi-login-email');}catch{}},
  async saveAfterLogin({email,password,remember}){
    this.choose(remember);
    if(!remember)return {emailSaved:false,passwordManagerRequested:false};
    let emailSaved=false;
    try{localStorage.setItem('nanumi-login-email',email);emailSaved=true;}catch{}
    // Passwords are handed only to the browser's own credential manager.
    // Never serialize a password to localStorage, sessionStorage, Supabase or logs.
    if(window.isSecureContext&&window.PasswordCredential&&navigator.credentials?.store){
      try{await navigator.credentials.store(new window.PasswordCredential({id:email,password,name:email}));return {emailSaved,passwordManagerRequested:true};}catch{}
    }
    return {emailSaved,passwordManagerRequested:false};
  },
};
