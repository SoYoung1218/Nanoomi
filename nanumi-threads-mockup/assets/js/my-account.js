'use strict';
window.NanumiAccount = class {
  constructor(client){this.client=client;}
  static preferences(value){return {enabled:value?.enabled===true,start:value?.start!==false,wishes:value?.wishes!==false,notices:value?.notices!==false,changes:value?.changes!==false,ended:value?.ended!==false};}
  async user(){const {data,error}=await this.client.auth.getUser();if(error||!data.user)throw new Error('로그인이 만료됐어요. 다시 로그인해 주세요.');return data.user;}
  async account(){const user=await this.user();return {email:user.email||'',providers:(user.identities||[]).map(i=>i.provider),notifications:window.NanumiAccount.preferences(user.user_metadata?.nanumi_notifications)};}
  async saveNotifications(value){await this.user();const preferences=window.NanumiAccount.preferences(value);const {error}=await this.client.auth.updateUser({data:{nanumi_notifications:preferences}});if(error)throw new Error('알림 설정을 저장하지 못했어요. 다시 시도해 주세요.');return preferences;}
  async saveProfile({nickname,file,currentPhoto}){
    nickname=nickname.trim();
    if(!/^[가-힣a-zA-Z0-9_]{2,12}$/.test(nickname))throw new Error('닉네임은 한글·영문·숫자·밑줄 2~12자로 입력해 주세요.');
    const user=await this.user();
    const check=await this.client.rpc('nanumi_nickname_available',{candidate:nickname});
    if(check.error)throw new Error('닉네임을 확인하지 못했어요. 다시 시도해 주세요.');
    if(check.data!==true)throw new Error('이미 사용 중인 닉네임이에요.');
    let photo=currentPhoto||'',uploaded;
    if(file){
      if(!['image/jpeg','image/png','image/webp','image/gif'].includes(file.type)||file.size>2*1024*1024)throw new Error('JPG·PNG·WebP·GIF 사진을 2MB 이하로 선택해 주세요.');
      const ext={'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/gif':'gif'}[file.type];
      uploaded=user.id+'/profile-'+crypto.randomUUID()+'.'+ext;
      const result=await this.client.storage.from('nanumi-giveaways').upload(uploaded,file,{contentType:file.type,upsert:false});
      if(result.error)throw new Error('프로필 사진을 저장하지 못했어요.');
      photo=this.client.storage.from('nanumi-giveaways').getPublicUrl(uploaded).data.publicUrl;
    }
    try{
      const {data,error}=await this.client.from('nanumi_profiles').update({nickname,photo_url:photo}).eq('id',user.id).select('id,nickname,photo_url,role,marketing').single();
      if(error||!data)throw new Error(error?.code==='23505'?'이미 사용 중인 닉네임이에요.':'프로필을 저장하지 못했어요. 다시 시도해 주세요.');
      return data;
    }catch(error){if(uploaded)await this.client.storage.from('nanumi-giveaways').remove([uploaded]).catch(()=>{});throw error;}
  }
};
