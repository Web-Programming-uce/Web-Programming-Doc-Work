package ec.edu.uce.skillcheck.core.instance;

import static org.mockito.BDDMockito.given;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import ec.edu.uce.skillcheck.core.error.GlobalExceptionHandler;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(InstanceController.class)
@AutoConfigureMockMvc(addFilters = false)
@Import(GlobalExceptionHandler.class)
class InstanceControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private InstanceService instanceService;

    @Test
    void getInstanceReturnsIdentityFromService() throws Exception {
        given(instanceService.getInstance()).willReturn(new InstanceResponse("core-a"));

        mockMvc.perform(get("/api/v1/instance"))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(content().json("{\"instanceId\":\"core-a\"}", true));
    }

    @Test
    void getInstanceReturnsSecondReplicaIdentity() throws Exception {
        given(instanceService.getInstance()).willReturn(new InstanceResponse("core-b"));

        mockMvc.perform(get("/api/v1/instance"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.instanceId").value("core-b"));
    }
}
