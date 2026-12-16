'use strict';
window.NanumiLoginMemory = {
  clearedAfterDeletion(){try{return localStorage.getItem('nanumi-login-cleared-after-deletion')==='true';}catch{return false;}},
  enabled(){try{return localStorage.getItem('nanumi-remember-login')==='true';}catch{return false;}},
  email(){try{return this.enabled()?localStorage.getItem('nanumi-login-email')||'':'';}catch{return '';}},
  choose(enabled){try{localStorage.setItem('nanumi-remember-login',String(enabled));if(!enabled)localStorage.removeItem('nanumi-login-email');}catch{}},
  async clearAfterDeletion(){
    this.choose(false);
    try{
      localStorage.removeItem('nanumi-remember-login');
      localStorage.removeItem('nanumi-login-email');
      localStorage.setItem('nanumi-login-cleared-after-deletion','true');
    }catch{}
    for(const form of document.querySelectorAll('[data-form="login"]')){
      form.reset();form.autocomplete='off';
      for(const field of [form.elements.email,form.elements.password])if(field){field.value='';field.defaultValue='';field.autocomplete='off';}
    }
    try{await navigator.credentials?.preventSilentAccess?.();}catch{}
  },
  async restoreInto(form){
    if(form&&this.clearedAfterDeletion()){
      form.autocomplete='off';
      for(const field of [form.elements.email,form.elements.password])if(field){field.value='';field.defaultValue='';field.autocomplete='off';}
      return;
    }
    if(!form||!this.enabled()||!window.isSecureContext||!window.PasswordCredential||!navigator.credentials?.get)return;
    // Let the browser return only credentials already approved for silent autofill.
    try{
      const credential=await navigator.credentials.get({password:true,mediation:'silent'});
      if(!credential||credential.type!=='password'||!form.isConnected||!this.enabled())return;
      const email=form.elements.email,password=form.elements.password;
      if(!email||!password||password.value||(email.value&&email.value!==credential.id))return;
      email.value=credential.id;password.value=credential.password;
      email.dispatchEvent(new Event('input',{bubbles:true}));password.dispatchEvent(new Event('input',{bubbles:true}));
    }catch{/* Native password autofill remains available on unsupported browsers. */}
  },
  async saveAfterLogin({email,password,remember}){
    try{localStorage.removeItem('nanumi-login-cleared-after-deletion');}catch{}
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
