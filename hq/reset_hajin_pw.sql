-- 김하진 실장 비밀번호 새로 정하기 (대표님 전용)
-- '여기에새비밀번호' 부분만 바꿔서 실행하세요. 8자 이상. 실행 후 이 창은 저장하지 말고 닫으세요.
update auth.users
   set encrypted_password = extensions.crypt('여기에새비밀번호', extensions.gen_salt('bf')),
       updated_at = now()
 where email = 'hajin6685@gmail.com';

select email, updated_at from auth.users where email = 'hajin6685@gmail.com';
